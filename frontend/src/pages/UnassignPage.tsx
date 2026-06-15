import { useNavigate } from 'react-router-dom';
export default function UnassignPage() {
  const navigate = useNavigate();
  return (
    <div className="empty-state">
      <div className="empty-state-icon">👤</div>
      <div className="empty-state-title">Unassign Tasks</div>
      <div className="empty-state-text">
        Remove assignees from tasks using the Tasks page or Task Detail view.
      </div>
      <button className="btn btn-primary" onClick={() => navigate('/tasks')}>
        Go to Tasks
      </button>
    </div>
  );
}