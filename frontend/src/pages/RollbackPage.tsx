import { useNavigate } from 'react-router-dom';

export default function RollbackPage() {
  const navigate = useNavigate();
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Rollback</h1>
      </div>
      <div className="card">
        <p>To rollback a deployment, go to the <span className="link" onClick={() => navigate('/deployments')}>Deployments</span> page and click the Rollback button on an active deployment.</p>
      </div>
    </div>
  );
}