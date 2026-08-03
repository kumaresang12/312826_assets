import { useNavigate } from 'react-router-dom';
export default function SummaryPage() {
  const navigate = useNavigate();
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Summary</h1>
      </div>
      <div className="card">
        <div className="card-body">
          <p>This page provides an overview of the migration project.</p>
          <div style={{ marginTop: '1rem', display: 'flex', gap: '1rem' }}>
            <button className="btn btn-primary" onClick={() => navigate('/')}>Go to Dashboard</button>
            <button className="btn btn-secondary" onClick={() => navigate('/phases')}>View Phases</button>
          </div>
        </div>
      </div>
    </div>
  );
}