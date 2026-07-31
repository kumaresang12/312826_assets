import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { clear_conversions } from '../api-client';
function getSessionId(): string {
  return localStorage.getItem('tz_session_id') || '';
}
export default function ClearPage() {
  const navigate = useNavigate();
  const [status, setStatus] = useState<'pending' | 'success' | 'error'>('pending');
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const sessionId = getSessionId();
    if (!sessionId) {
      setStatus('error');
      setError('No session found');
      return;
    }
    const doClear = async () => {
      try {
        await clear_conversions(sessionId);
        setStatus('success');
        setTimeout(() => navigate('/history'), 1500);
      } catch (e) {
        setStatus('error');
        setError((e as Error).message);
      }
    };
    doClear();
  }, [navigate]);
  return (
    <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
      {status === 'pending' && (
        <>
          <div className="loading-spinner" style={{ margin: '0 auto 1rem' }}></div>
          <p>Clearing history...</p>
        </>
      )}
      {status === 'success' && (
        <>
          <div style={{ fontSize: '2rem', marginBottom: '1rem' }}>✅</div>
          <p>History cleared! Redirecting...</p>
        </>
      )}
      {status === 'error' && (
        <>
          <div style={{ fontSize: '2rem', marginBottom: '1rem' }}>❌</div>
          <p style={{ color: 'var(--color-danger)' }}>{error}</p>
          <button className="btn btn-primary" onClick={() => navigate('/history')} style={{ marginTop: '1rem' }}>
            Go Back
          </button>
        </>
      )}
    </div>
  );
}