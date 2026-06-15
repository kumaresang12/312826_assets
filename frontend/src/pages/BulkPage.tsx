import { useNavigate } from 'react-router-dom';
export default function BulkPage() {
  const navigate = useNavigate();
  return (
    <div className="empty-state">
      <div className="empty-state-icon">📦</div>
      <div className="empty-state-title">Bulk Operations</div>
      <div className="empty-state-text">
        Use the Tasks page to select multiple tasks and perform bulk updates.
      </div>
      <button className="btn btn-primary" onClick={() => navigate('/tasks')}>
        Go to Tasks
      </button>
    </div>
  );
}