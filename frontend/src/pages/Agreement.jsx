import { useLocation, useNavigate } from 'react-router-dom';

export default function Agreement() {
  const { state } = useLocation();
  const navigate = useNavigate();

  if (!state?.agreement) {
    return (
      <div className="loading-screen">
        <p>No agreement found.</p>
        <button className="btn-back" onClick={() => navigate('/chat')}>
          ← Back to Chat
        </button>
      </div>
    );
  }

  const { agreement, parties = [] } = state;

  const handlePrint = () => window.print();

  return (
    <div className="agreement-container">
      <div className="agreement-header">
        <h1>📄 AI-Generated <span>Agreement</span></h1>
        <button className="btn-back" onClick={() => navigate('/chat')}>
          ← Back to Chat
        </button>
      </div>

      {parties.length > 0 && (
        <div className="agreement-parties">
          {parties.map((party, idx) => (
            <span key={idx} className="party-chip">
              👤 {party}
            </span>
          ))}
        </div>
      )}

      <div className="agreement-card">
        <pre className="agreement-text">{agreement}</pre>
      </div>

      <div className="agreement-actions">
        <button className="btn-print" onClick={handlePrint} id="print-agreement-btn">
          🖨️ Print / Save as PDF
        </button>
      </div>
    </div>
  );
}
