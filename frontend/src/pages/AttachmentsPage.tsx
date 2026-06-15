import { useNavigate } from 'react-router-dom';
export default function AttachmentsPage() {
  const navigate = useNavigate();
  return (
    <div className="empty-state">
      <div className="empty-state-icon">📎</div>
      <div className="empty-state-title">Task Attachments</div>
      <div className="empty-state-text">
        Upload and manage attachments from the Task Detail page.
      </div>
      <button className="btn btn-primary" onClick={() => navigate('/tasks')}>
        Go to Tasks
      </button>
    </div>
  );
}