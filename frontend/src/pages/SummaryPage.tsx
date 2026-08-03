import { useNavigate } from 'react-router-dom';
export default function SummaryPage() {
  const navigate = useNavigate();
  return (
    <div className="empty-state">
      <div className="empty-state-title">Summary</div>
      <p style={{ marginTop: 8, color: 'var(--gray-500)' }}>Summary statistics are available on the Dashboard.</p>
      <button className="btn btn-primary" style={{ marginTop: 16 }} onClick={() => navigate('/dashboard')}>Go to Dashboard</button>
    </div>
  );
}