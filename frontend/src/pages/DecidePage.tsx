import { useNavigate } from 'react-router-dom';
export default function DecidePage() {
  const navigate = useNavigate();
  return (
    <div className="empty-state">
      <div className="empty-state-title">Approval decisions are made from the Approvals page</div>
      <button className="btn btn-primary" onClick={() => navigate('/approvals')}>Go to Approvals</button>
    </div>
  );
}