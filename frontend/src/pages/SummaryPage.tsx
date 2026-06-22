import { useNavigate } from 'react-router-dom';

export default function SummaryPage() {
  const navigate = useNavigate();
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Summary</h1>
      </div>
      <div className="card">
        <p>View the migration summary on the <span className="link" onClick={() => navigate('/dashboard')}>Dashboard</span>.</p>
      </div>
    </div>
  );
}