import { useNavigate } from 'react-router-dom';
export default function SummaryPage() {
  const navigate = useNavigate();
  return (
    <div className="empty-state">
      <div className="empty-state-icon">📊</div>
      <div className="empty-state-text">Summary data is available on the Dashboard</div>
      <button className="btn btn-primary" onClick={() => navigate('/')}>Go to Dashboard</button>
    </div>
  );
}