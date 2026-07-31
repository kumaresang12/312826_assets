import { useNavigate } from 'react-router-dom';

export default function SessionPage() {
  const navigate = useNavigate();

  return (
    <div className="card" style={{ textAlign: 'center', maxWidth: '500px', margin: '2rem auto' }}>
      <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>⏳</div>
      <h1 style={{ marginBottom: '1rem' }}>Processing Checkout</h1>
      <p style={{ color: 'var(--gray-600)', marginBottom: '1.5rem' }}>
        Please wait while we prepare your checkout session...
      </p>
      <button className="btn btn-secondary" onClick={() => navigate('/cart')}>
        Return to Cart
      </button>
    </div>
  );
}