import { useNavigate } from 'react-router-dom';
export default function SummaryPage() {
  const navigate = useNavigate();
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Summary</h1>
        <button className="btn btn-secondary" onClick={() => navigate('/dashboard')}>Back to Dashboard</button>
      </div>
      <div className="card">
        <p>Dashboard summary is available on the main Dashboard page.</p>
      </div>
    </div>
  );
}