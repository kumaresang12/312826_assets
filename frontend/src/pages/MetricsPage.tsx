import { useNavigate } from 'react-router-dom';
export default function MetricsPage() {
  const navigate = useNavigate();
  return (
    <div className="empty-state">
      <div className="empty-state-title">Metrics</div>
      <p style={{ marginTop: 8, color: 'var(--gray-500)' }}>Metrics are displayed on individual Deployment Detail pages.</p>
      <button className="btn btn-primary" style={{ marginTop: 16 }} onClick={() => navigate('/deployments')}>Go to Deployments</button>
    </div>
  );
}