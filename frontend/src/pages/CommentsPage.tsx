import { useNavigate } from 'react-router-dom';
export default function CommentsPage() {
  const navigate = useNavigate();
  return (
    <div className="empty-state">
      <div className="empty-state-icon">💬</div>
      <div className="empty-state-title">Task Comments</div>
      <div className="empty-state-text">
        View and manage comments from the Task Detail page.
      </div>
      <button className="btn btn-primary" onClick={() => navigate('/tasks')}>
        Go to Tasks
      </button>
    </div>
  );
}