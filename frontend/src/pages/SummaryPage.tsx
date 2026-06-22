import { useNavigate } from 'react-router-dom';
export default function SummaryPage() {
  const navigate = useNavigate();
  return (
    <div className="card">
      <div className="card-header"><h3 className="card-title">Summary</h3></div>
      <div className="empty-state">
        <p>Summary information is available on the Dashboard.</p>
        <button className="btn btn-primary" onClick={() => navigate('/dashboard')}>Go to Dashboard</button>
      </div>
    </div>
  );
}