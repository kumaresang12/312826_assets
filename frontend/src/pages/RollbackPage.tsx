import { useNavigate } from 'react-router-dom';
export default function RollbackPage() {
  const navigate = useNavigate();
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Rollback</h1>
      </div>
      <div className="card">
        <div className="card-body">
          <p>Rollback functionality is available on the Deployments page and Application detail page.</p>
          <button className="btn btn-primary" onClick={() => navigate('/deployments')} style={{ marginTop: '1rem' }}>Go to Deployments</button>
        </div>
      </div>
    </div>
  );
}