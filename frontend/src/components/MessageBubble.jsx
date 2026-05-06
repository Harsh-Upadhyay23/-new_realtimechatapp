export default function MessageBubble({ msg }) {
  const { sender, message, timestamp, isOwn } = msg;

  const formattedTime = timestamp
    ? new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : '';

  return (
    <div className={`message-wrapper ${isOwn ? 'own' : 'other'}`}>
      {!isOwn && <span className="message-sender">{sender}</span>}
      <div className="message-bubble">{message}</div>
      {formattedTime && <span className="message-time">{formattedTime}</span>}
    </div>
  );
}
