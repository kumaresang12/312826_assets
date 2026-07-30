import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { refresh_token } from '../api-client';
export default function RefreshPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const handleRefresh = async () => {
    const rt = localStorage.getItem('refresh_token');
    if (!rt) {
      setToast('No refresh token found');
      return;
    }
    setLoading(true);
    try {
      const tokens = await refresh_token({ refresh_token: rt });
      localStorage.setItem('access_token', tokens.access_token);
      localStorage.setItem('refresh_token', tokens.refresh_token);
      setToast('Tokens refreshed successfully');
      setTimeout(() => navigate('/dashboard'), 1000);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setLoading(false);
    }
  };
  return (
    <div className="card">
      <h1>Refresh Token</h1>
      <p style={{ marginBottom: '1rem' }}>Click to refresh your authentication tokens.</p>
      <button className="btn btn-primary" onClick={handleRefresh} disabled={loading}>
        {loading ? 'Refreshing...' : 'Refresh Tokens'}
      </button>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}