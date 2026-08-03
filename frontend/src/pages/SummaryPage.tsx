import { useNavigate } from 'react-router-dom';

export default function SummaryPage() {
  const navigate = useNavigate();
  return (
    <div style={{ textAlign: 'center', padding: '4rem' }}>
      <h1>Migration Tracker</h1>
      <p style={{ color: 'var(--color-text-secondary)', marginTop: '1rem' }}>Track your Angular to React migration progress</p>
      <button className="btn btn-primary" style={{ marginTop: '2rem' }} onClick={() => navigate('/dashboard')}>
        Go to Dashboard
      </button>
    </div>
  );
}