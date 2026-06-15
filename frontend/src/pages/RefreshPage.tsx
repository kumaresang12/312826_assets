import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { refresh_token } from '../api-client';
export default function RefreshPage() {
  const navigate = useNavigate();
  const [token, setToken] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const handleRefresh = async () => {
    setLoading(true);
    try {
      await refresh_token({ refresh_token: token });
      navigate('/dashboard');
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  return (
    <>
      <div className="topbar">
        <h1 className="page-title">Refresh Token</h1>
      </div>
      <div className="card" style={{ maxWidth: '500px' }}>
        <div className="form-group">
          <label className="form-label">Refresh Token</label>
          <input type="text" className="form-input" value={token} onChange={e => setToken(e.target.value)} />
        </div>
        {error && <p style={{ color: 'var(--color-danger)', marginBottom: '16px' }}>{error}</p>}
        <button className="btn btn-primary" onClick={handleRefresh} disabled={loading}>
          {loading ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>
    </>
  );
}