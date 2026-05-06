const LANG_LABELS = {
  en: 'English', hi: 'Hindi', fr: 'French', es: 'Spanish',
  de: 'German', ar: 'Arabic', zh: 'Chinese', ja: 'Japanese',
  pt: 'Portuguese', ru: 'Russian', mr: 'Marathi', ta: 'Tamil',
};

export default function OnlineUsers({ users, currentUser }) {
  if (users.length === 0) {
    return (
      <div className="online-users-list">
        <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', padding: '0.5rem 0.6rem' }}>
          No users online
        </p>
      </div>
    );
  }

  return (
    <div className="online-users-list">
      {users.map((username) => {
        const isOwn = username === currentUser;
        const initial = username.charAt(0).toUpperCase();
        return (
          <div key={username} className="online-user-item">
            <div className={`user-avatar ${isOwn ? 'own' : ''}`}>
              {initial}
              <div className="online-dot" />
            </div>
            <div className="user-info">
              <div className="user-name">
                {username} {isOwn && '(you)'}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
