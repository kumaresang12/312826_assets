import { useNavigate } from 'react-router-dom';
export default function PromotePage() {
  const navigate = useNavigate();
  return (
    <div className="detail-page">
      <div className="page-header">
        <h1 className="page-title">Promote</h1>
        <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
      </div>
      <div className="card">
        <div className="card-body">
          <p>Promote actions are available on individual canary deployment detail pages.</p>
          <button className="btn btn-primary" onClick={() => navigate('/deployments')}>Go to Deployments</button>
        </div>
      </div>
    </div>
  );
}