import { useNavigate } from 'react-router-dom';
export default function RecentActivityPage() {
  const navigate = useNavigate();
  return (
    <div className="empty-state">
      <div className="empty-state-icon">📜</div>
      <div className="empty-state-title">Recent Activity</div>
      <div className="empty-state-text">
        View recent activity on the Dashboard.
      </div>
      <button className="btn btn-primary" onClick={() => navigate('/')}>
        Go to Dashboard
      </button>
    </div>
  );
}