import { useState } from 'react';
import { refresh_token } from '../api-client';

export default function RefreshPage() {
  const [refreshTokenValue, setRefreshTokenValue] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<string>('');

  const handleRefresh = async () => {
    setLoading(true);
    setResult('');
    
    try {
      const response = await refresh_token({ refresh_token: refreshTokenValue });
      localStorage.setItem('access_token', response.access_token);
      localStorage.setItem('refresh_token', response.refresh_token);
      setResult('Token refreshed successfully');
    } catch (error) {
      setResult(`Error: ${(error as Error).message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page-content">
      <div className="page-header">
        <h1 className="page-title">Refresh Token</h1>
        <p className="page-subtitle">Refresh your access token</p>
      </div>

      <div className="card">
        <div className="card-content">
          <div className="form-group">
            <label className="form-label">Refresh Token</label>
            <input
              type="text"
              className="form-input"
              value={refreshTokenValue}
              onChange={(e) => setRefreshTokenValue(e.target.value)}
              placeholder="Enter refresh token"
            />
          </div>
          <button 
            className="btn btn-primary" 
            onClick={handleRefresh}
            disabled={loading || !refreshTokenValue}
          >
            {loading ? 'Refreshing...' : 'Refresh Token'}
          </button>
          
          {result && (
            <div style={{ 
              marginTop: '1rem', 
              padding: '1rem', 
              background: result.startsWith('Error') ? '#fee2e2' : '#d1fae5',
              color: result.startsWith('Error') ? '#dc2626' : '#059669',
              borderRadius: '0.375rem'
            }}>
              {result}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}