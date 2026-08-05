import { useNavigate } from 'react-router-dom';

export default function ResendWelcomePage() {
  const navigate = useNavigate();
  return (
    <div className="card" style={{ textAlign: 'center', padding: '2rem' }}>
      <h2>Resend Welcome Messages</h2>
      <p style={{ color: 'var(--gray-500)', marginTop: '1rem' }}>
        Use the customer detail page to resend welcome messages.
      </p>
      <button className="btn btn-primary" style={{ marginTop: '1rem' }} onClick={() => navigate('/customers')}>
        Go to Customers
      </button>
    </div>
  );
}