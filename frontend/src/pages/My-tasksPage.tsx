import { useNavigate } from 'react-router-dom';
export default function MyTasksPage() {
  const navigate = useNavigate();
  return (
    <div className="empty-state">
      <div className="empty-state-icon">📋</div>
      <div className="empty-state-title">My Tasks</div>
      <div className="empty-state-text">
        View your assigned tasks on the Dashboard.
      </div>
      <button className="btn btn-primary" onClick={() => navigate('/')}>
        Go to Dashboard
      </button>
    </div>
  );
}