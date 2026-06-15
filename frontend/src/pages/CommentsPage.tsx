import { useNavigate } from 'react-router-dom';
export default function CommentsPage() {
  const navigate = useNavigate();
  return (
    <div>
      <div className="detail-back" onClick={() => navigate(-1)}>← Back</div>
      <div className="card">
        <p>Comments are displayed in the task detail page. Please navigate to a specific task.</p>
        <button className="btn btn-primary" onClick={() => navigate('/tasks')}>Go to Tasks</button>
      </div>
    </div>
  );
}