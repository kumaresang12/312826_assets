import React, { useState } from 'react';
import { refresh_token } from '../api-client';

export default function RefreshPage() {
  const [form, setForm] = useState({ refresh_token: '' });
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const response = await refresh_token(form);
      localStorage.setItem('access_token', response.access_token);
      localStorage.setItem('refresh_token', response.refresh_token);
      setResult('Tokens refreshed successfully');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <h1 className="auth-title">Refresh Token</h1>
        
        {error && (
          <div className="toast toast-error">
            {error}
          </div>
        )}

        {result && (
          <div className="toast toast-success">
            {result}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-grid">
            <div className="form-group">
              <label className="form-label">Refresh Token</label>
              <input
                type="text"
                className="form-input"
                value={form.refresh_token}
                onChange={(e) => setForm({ refresh_token: e.target.value })}
                placeholder="Enter refresh token"
                required
              />
            </div>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={loading}
            >
              {loading ? 'Refreshing...' : 'Refresh Token'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}