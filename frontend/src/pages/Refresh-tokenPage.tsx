import { useState } from 'react';
import { refresh_token } from '../api-client';
import { useAuth } from '../App';
export default function RefreshTokenPage() {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const { setAuth, user } = useAuth();
  const handleRefresh = async () => {
    const storedRefresh = localStorage.getItem('refreshToken');
    if (!storedRefresh) {
      setMessage('No refresh token available');
      return;
    }
    setLoading(true);
    try {
      const res = await refresh_token({ refresh_token: storedRefresh });
      if (res.user && res.access_token) {
        setAuth(res.user, res.access_token, res.refresh_token || null);
        setMessage('Token refreshed successfully');
      }
    } catch (err) {
      setMessage((err as Error).message);
    } finally {
      setLoading(false);
    }
  };
  return (
    <div className="card">
      <div className="card-header">Refresh Token</div>
      <div className="card-body">
        <p style={{ marginBottom: '1rem', color: 'var(--color-text-muted)' }}>
          Current user: {user?.email || 'Not logged in'}
        </p>
        <button className="btn btn-primary" onClick={handleRefresh} disabled={loading}>
          {loading ? 'Refreshing...' : 'Refresh Access Token'}
        </button>
        {message && <p style={{ marginTop: '1rem' }}>{message}</p>}
      </div>
    </div>
  );
}