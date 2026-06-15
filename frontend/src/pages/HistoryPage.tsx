import { useNavigate } from 'react-router-dom';
export default function HistoryPage() {
  const navigate = useNavigate();
  return (
    <div className="empty-state">
      <div className="empty-state-icon">📜</div>
      <div className="empty-state-title">Task History</div>
      <div className="empty-state-text">
        View task history from the Task Detail page by clicking on the History tab.
      </div>
      <button className="btn btn-primary" onClick={() => navigate('/tasks')}>
        Go to Tasks
      </button>
    </div>
  );
}