import { useNavigate } from 'react-router-dom';
export default function SummaryPage() {
  const navigate = useNavigate();
  return (
    <div className="empty-state">
      <div className="empty-state-icon">📋</div>
      <h2>Summary</h2>
      <p>View detailed summaries and reports</p>
      <button className="btn btn-primary" style={{ marginTop: '1rem' }} onClick={() => navigate('/dashboard')}>Go to Dashboard</button>
    </div>
  );
}