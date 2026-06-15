import { useNavigate } from 'react-router-dom';
export default function CancelPage() {
  const navigate = useNavigate();
  return (
    <div className="card">
      <div className="empty-state">
        <div className="empty-state-title">Cancel Job</div>
        <p className="empty-state-text">Navigate to a specific extraction job to cancel it.</p>
        <button className="btn btn-primary" onClick={() => navigate('/extraction-jobs')}>Go to Extraction Jobs</button>
      </div>
    </div>
  );
}