const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const mongoose = require('mongoose');
const cors = require('cors');
const axios = require('axios');
const jwt = require('jsonwebtoken');
require('dotenv').config();

const authRoutes = require('./routes/auth');
const messageRoutes = require('./routes/messages');
const { verifyToken } = require('./middleware/authMiddleware');
const Message = require('./models/Message');

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: { origin: 'http://localhost:5173', methods: ['GET', 'POST'] }
});

// MongoDB Connection
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('✅ MongoDB connected'))
  .catch(err => console.error('❌ MongoDB error:', err));

// Middleware
app.use(cors({ origin: 'http://localhost:5173' }));
app.use(express.json());

// Routes
app.use('/api/auth', authRoutes);
app.use('/api', verifyToken, messageRoutes);

// Health check
app.get('/', (req, res) => res.json({ status: 'PropChat API running 🚀' }));

// Online Users Map: { username: { socketId, language } }
const onlineUsers = {};

// Translation Function
async function translateMessage(text, sourceLang, targetLang) {
  if (sourceLang === targetLang) return text;
  const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=${sourceLang}|${targetLang}`;
  try {
    const response = await axios.get(url);
    return response.data.responseData.translatedText || text;
  } catch {
    return text;
  }
}

// Socket.IO JWT Auth Middleware
io.use((socket, next) => {
  const token = socket.handshake.auth.token;
  if (!token) return next(new Error('Authentication error: no token'));
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    socket.user = decoded;
    next();
  } catch {
    next(new Error('Authentication error: invalid token'));
  }
});

// Socket.IO Events
io.on('connection', (socket) => {
  const { username, language } = socket.user;
  console.log(`✅ ${username} connected`);

  onlineUsers[username] = { socketId: socket.id, language: language || 'en' };
  io.emit('update users', Object.keys(onlineUsers));

  // Handle incoming message
  socket.on('chat message', async ({ message }) => {
    const senderData = onlineUsers[username];
    if (!senderData) return;

    // Persist to MongoDB
    try {
      const newMsg = new Message({ sender: username, message, sourceLang: senderData.language });
      await newMsg.save();
    } catch (err) {
      console.error('Save message error:', err);
    }

    // Translate & deliver to each online user
    for (const [user, userData] of Object.entries(onlineUsers)) {
      let finalMessage = message;
      if (userData.language !== senderData.language) {
        finalMessage = await translateMessage(message, senderData.language, userData.language);
      }
      io.to(userData.socketId).emit('chat message', {
        sender: username,
        message: finalMessage,
        timestamp: new Date().toISOString()
      });
    }
  });

  // Typing indicators
  socket.on('typing', () => socket.broadcast.emit('typing', username));
  socket.on('stop typing', () => socket.broadcast.emit('stop typing'));

  socket.on('disconnect', () => {
    delete onlineUsers[username];
    io.emit('update users', Object.keys(onlineUsers));
    console.log(`❌ ${username} disconnected`);
  });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => console.log(`🚀 Server running on http://localhost:${PORT}`));
