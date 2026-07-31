import { useNavigate } from 'react-router-dom';
export default function SummaryPage() {
  const navigate = useNavigate();
  return (
    <div className="empty-state">
      <h3>Summary</h3>
      <p>This page is a placeholder. Please use the Dashboard for summary statistics.</p>
      <button className="btn btn-primary" onClick={() => navigate('/dashboard')}>Go to Dashboard</button>
    </div>
  );
}