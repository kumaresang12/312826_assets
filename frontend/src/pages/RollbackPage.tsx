import { useNavigate } from 'react-router-dom';
export default function RollbackPage() {
  const navigate = useNavigate();
  return (
    <div className="empty-state">
      <div className="empty-state-title">Rollback</div>
      <p style={{ marginTop: 8, color: 'var(--gray-500)' }}>Rollback functionality is available on the Deployment Detail page.</p>
      <button className="btn btn-primary" style={{ marginTop: 16 }} onClick={() => navigate('/deployments')}>Go to Deployments</button>
    </div>
  );
}