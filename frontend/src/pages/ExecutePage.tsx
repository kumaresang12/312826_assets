import { useNavigate } from 'react-router-dom';
export default function ExecutePage() {
  const navigate = useNavigate();
  return (
    <div className="card">
      <div className="empty-state">
        <div className="empty-state-title">Execute Workflow</div>
        <p className="empty-state-text">Navigate to a specific workflow to execute it.</p>
        <button className="btn btn-primary" onClick={() => navigate('/workflows')}>Go to Workflows</button>
      </div>
    </div>
  );
}