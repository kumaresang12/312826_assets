import { useNavigate } from 'react-router-dom';
export default function CancelPage() {
  const navigate = useNavigate();
  return (
    <div className="empty-state">
      <div className="empty-state-icon">⏹️</div>
      <div className="empty-state-title">Cancel Executions</div>
      <p className="empty-state-text">Use the Executions page to cancel running pipelines.</p>
      <button className="btn btn-primary" onClick={() => navigate('/executions')}>Go to Executions</button>
    </div>
  );
}