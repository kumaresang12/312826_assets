import { useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

export default function VerifyPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  useEffect(() => {
    if (id) {
      navigate(`/registrations/${id}`);
    } else {
      navigate('/registrations');
    }
  }, [id, navigate]);

  return (
    <div style={{ textAlign: 'center', padding: '3rem' }}>
      <div className="loading-spinner" style={{ width: '32px', height: '32px' }}></div>
      <p style={{ marginTop: '1rem', color: 'var(--color-text-muted)' }}>Redirecting...</p>
    </div>
  );
}