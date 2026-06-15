import { useNavigate } from 'react-router-dom';
export default function RetryPage() {
  const navigate = useNavigate();
  return (
    <div className="empty-state">
      <div className="empty-state-icon">🔄</div>
      <div className="empty-state-title">Retry Executions</div>
      <p className="empty-state-text">Use the Executions page to retry failed pipelines.</p>
      <button className="btn btn-primary" onClick={() => navigate('/executions')}>Go to Executions</button>
    </div>
  );
}