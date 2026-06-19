import { useNavigate } from 'react-router-dom';

export default function SummaryPage() {
  const navigate = useNavigate();
  return (
    <div className="empty-state">
      <h2>Summary</h2>
      <p>This page redirects to the dashboard for a full summary view.</p>
      <button className="btn btn-primary" onClick={() => navigate('/dashboard')}>Go to Dashboard</button>
    </div>
  );
}