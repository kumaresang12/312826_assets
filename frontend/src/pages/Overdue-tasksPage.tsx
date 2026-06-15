import { useNavigate } from 'react-router-dom';
export default function OverdueTasksPage() {
  const navigate = useNavigate();
  return (
    <div className="empty-state">
      <div className="empty-state-icon">🚨</div>
      <div className="empty-state-title">Overdue Tasks</div>
      <div className="empty-state-text">
        View overdue tasks on the Dashboard.
      </div>
      <button className="btn btn-primary" onClick={() => navigate('/')}>
        Go to Dashboard
      </button>
    </div>
  );
}