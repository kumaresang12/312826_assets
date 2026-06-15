import { useNavigate } from 'react-router-dom';
export default function AssignPage() {
  const navigate = useNavigate();
  return (
    <div className="empty-state">
      <div className="empty-state-icon">👤</div>
      <div className="empty-state-title">Task Assignment</div>
      <div className="empty-state-text">
        Assign tasks to users directly from the Tasks page or Task Detail view.
      </div>
      <button className="btn btn-primary" onClick={() => navigate('/tasks')}>
        Go to Tasks
      </button>
    </div>
  );
}