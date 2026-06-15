import { useNavigate } from 'react-router-dom';

export default function SummaryPage() {
  const navigate = useNavigate();
  return (
    <div className="empty-state">
      <div className="empty-icon">📊</div>
      <div className="empty-title">Summary Page</div>
      <p className="empty-text">Redirecting to dashboard...</p>
      <button className="btn btn-primary" onClick={() => navigate('/')}>Go to Dashboard</button>
    </div>
  );
}