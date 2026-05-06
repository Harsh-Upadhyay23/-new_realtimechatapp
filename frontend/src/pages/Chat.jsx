import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { io } from 'socket.io-client';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import MessageBubble from '../components/MessageBubble';
import OnlineUsers from '../components/OnlineUsers';

const API = 'http://localhost:5000';

export default function Chat() {
  const { user, token, logout } = useAuth();
  const navigate = useNavigate();

  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [typingUser, setTypingUser] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [connected, setConnected] = useState(false);

  const socketRef = useRef(null);
  const messagesEndRef = useRef(null);
  const typingTimerRef = useRef(null);

  // Load chat history from MongoDB
  useEffect(() => {
    const loadHistory = async () => {
      try {
        const { data } = await axios.get(`${API}/api/messages`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const formatted = data.map((m) => ({
          sender: m.sender,
          message: m.message,
          timestamp: m.createdAt,
          isOwn: m.sender === user.username,
        }));
        setMessages(formatted);
      } catch (err) {
        console.error('History load error:', err);
      }
    };
    loadHistory();
  }, [token, user.username]);

  // Socket.IO connection
  useEffect(() => {
    const socket = io(API, { auth: { token } });
    socketRef.current = socket;

    socket.on('connect', () => {
      setConnected(true);
      socket.emit('user connected', { username: user.username, language: user.language });
    });

    socket.on('disconnect', () => setConnected(false));

    socket.on('chat message', (data) => {
      setMessages((prev) => [
        ...prev,
        { ...data, isOwn: data.sender === user.username },
      ]);
    });

    socket.on('update users', (users) => setOnlineUsers(users));

    socket.on('typing', (username) => setTypingUser(username));
    socket.on('stop typing', () => setTypingUser(''));

    return () => socket.disconnect();
  }, [token, user]);

  // Auto-scroll to latest message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, typingUser]);

  const sendMessage = useCallback(() => {
    if (!input.trim() || !socketRef.current) return;
    socketRef.current.emit('chat message', { message: input.trim() });
    socketRef.current.emit('stop typing');
    setInput('');
    clearTimeout(typingTimerRef.current);
  }, [input]);

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const handleInputChange = (e) => {
    setInput(e.target.value);
    if (socketRef.current) {
      socketRef.current.emit('typing');
      clearTimeout(typingTimerRef.current);
      typingTimerRef.current = setTimeout(() => {
        socketRef.current.emit('stop typing');
      }, 2000);
    }
  };

  const generateAgreement = async () => {
    setIsGenerating(true);
    try {
      const { data } = await axios.post(
        `${API}/api/agreement`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      navigate('/agreement', {
        state: { agreement: data.agreement, parties: data.parties },
      });
    } catch (err) {
      alert(err.response?.data?.message || 'Error generating agreement.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleLogout = () => {
    socketRef.current?.disconnect();
    logout();
    navigate('/login');
  };

  return (
    <div className="chat-layout">
      {/* Sidebar */}
      <aside className="sidebar">
        <div className="sidebar-logo">
          <div className="sidebar-logo-icon">🏠</div>
          <h2>Prop<span>Chat</span></h2>
        </div>

        <p className="sidebar-section-title">
          Online · {onlineUsers.length}
        </p>

        <OnlineUsers users={onlineUsers} currentUser={user.username} />

        <div className="sidebar-actions">
          <button
            className="btn-agreement"
            onClick={generateAgreement}
            disabled={isGenerating}
            id="generate-agreement-btn"
          >
            {isGenerating ? '⏳ Generating...' : '📄 Generate Agreement'}
          </button>
          <button
            className="btn-logout"
            onClick={handleLogout}
            id="logout-btn"
          >
            🚪 Logout
          </button>
        </div>
      </aside>

      {/* Chat Main */}
      <main className="chat-main">
        <header className="chat-header">
          <div className="chat-header-info">
            <h3>Global Chat Room</h3>
            <p>Messages auto-translate to each user&apos;s language</p>
          </div>
          <div className="chat-header-badge">
            <span
              style={{
                width: 7,
                height: 7,
                borderRadius: '50%',
                background: connected ? '#10b981' : '#ef4444',
                display: 'inline-block',
              }}
            />
            {connected ? 'Live' : 'Connecting...'}
          </div>
        </header>

        <div className="messages-area" id="messages-area">
          {messages.length === 0 ? (
            <div className="empty-chat">
              <div className="empty-chat-icon">💬</div>
              <p>No messages yet. Start the conversation!</p>
            </div>
          ) : (
            messages.map((msg, idx) => (
              <MessageBubble key={idx} msg={msg} />
            ))
          )}

          {typingUser && (
            <div className="typing-indicator">
              <div className="typing-dots">
                <span /><span /><span />
              </div>
              <span>{typingUser} is typing...</span>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        <div className="input-bar">
          <input
            id="message-input"
            type="text"
            placeholder="Type a message..."
            value={input}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            autoComplete="off"
          />
          <button
            className="btn-send"
            onClick={sendMessage}
            disabled={!input.trim()}
            id="send-btn"
            aria-label="Send message"
          >
            ➤
          </button>
        </div>
      </main>
    </div>
  );
}
