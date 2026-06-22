import { useNavigate } from 'react-router-dom';
export default function RollbackPage() {
  const navigate = useNavigate();
  return (
    <div className="card">
      <div className="card-header"><h3 className="card-title">Rollback</h3></div>
      <div className="empty-state">
        <p>Rollback functionality is available from the Deployments page.</p>
        <button className="btn btn-primary" onClick={() => navigate('/deployments')}>Go to Deployments</button>
      </div>
    </div>
  );
}