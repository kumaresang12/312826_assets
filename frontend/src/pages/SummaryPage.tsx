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
          <p>Welcome to the Migration Tracker. Use the sidebar to navigate between different sections.</p>
          <div style={{ marginTop: '1rem', display: 'flex', gap: '1rem' }}>
            <button className="btn btn-primary" onClick={() => navigate('/dashboard')}>View Dashboard</button>
            <button className="btn btn-secondary" onClick={() => navigate('/phases')}>Manage Phases</button>
          </div>
        </div>
      </div>
    </div>
  );
}