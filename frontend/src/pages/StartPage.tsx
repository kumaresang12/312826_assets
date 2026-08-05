import { useNavigate } from 'react-router-dom';

export default function StartPage() {
  const navigate = useNavigate();
  return (
    <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
      <h1 style={{ marginBottom: '1rem' }}>Welcome to Customer Portal</h1>
      <p style={{ color: 'var(--gray-500)', marginBottom: '2rem' }}>
        Get started with onboarding or manage existing customers
      </p>
      <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
        <button className="btn btn-primary" onClick={() => navigate('/onboarding')}>
          Start Onboarding
        </button>
        <button className="btn btn-secondary" onClick={() => navigate('/customers')}>
          View Customers
        </button>
      </div>
    </div>
  );
}