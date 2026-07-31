import { useNavigate } from 'react-router-dom';

export default function SummaryPage() {
  const navigate = useNavigate();
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Summary</h1>
      </div>
      <div className="card">
        <p>Welcome to the Migration Tracker. Use the navigation to explore:</p>
        <ul style={{ marginTop: '1rem', marginLeft: '1.5rem' }}>
          <li><span className="link" onClick={() => navigate('/dashboard')}>Dashboard</span> — Overview of migration progress</li>
          <li><span className="link" onClick={() => navigate('/components')}>Components</span> — Manage migration components</li>
          <li><span className="link" onClick={() => navigate('/tasks')}>Tasks</span> — Track migration tasks</li>
          <li><span className="link" onClick={() => navigate('/metrics')}>Metrics</span> — Record performance metrics</li>
        </ul>
      </div>
    </div>
  );
}