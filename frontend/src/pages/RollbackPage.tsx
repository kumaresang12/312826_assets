import { useNavigate } from 'react-router-dom';
export default function RollbackPage() {
  const navigate = useNavigate();
  return (
    <div className="empty-state">
      <div className="empty-state-icon">⏪</div>
      <div className="empty-state-text">Rollback functionality is available on the Deployments page</div>
      <button className="btn btn-primary" onClick={() => navigate('/deployments')}>Go to Deployments</button>
    </div>
  );
}