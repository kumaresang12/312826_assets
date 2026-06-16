import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { refresh_token } from '../api-client';
export default function RefreshPage() {
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const doRefresh = async () => {
      const storedRefresh = localStorage.getItem('refresh_token');
      if (!storedRefresh) {
        navigate('/login');
        return;
      }
      try {
        const response = await refresh_token({ refresh_token: storedRefresh });
        localStorage.setItem('access_token', response.access_token);
        localStorage.setItem('refresh_token', response.refresh_token);
        navigate('/dashboard');
      } catch (err) {
        setError((err as Error).message);
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
        setTimeout(() => navigate('/login'), 2000);
      }
    };
    doRefresh();
  }, [navigate]);
  return (
    <div className="auth-container">
      <div className="auth-card">
        <div className="auth-header">
          <div className="auth-logo">A</div>
          <h1 className="auth-title">Refreshing Session</h1>
        </div>
        {error ? (
          <div style={{ textAlign: 'center' }}>
            <p style={{ color: 'var(--error)', marginBottom: 16 }}>{error}</p>
            <p style={{ color: 'var(--text-secondary)' }}>Redirecting to login...</p>
          </div>
        ) : (
          <div style={{ textAlign: 'center', padding: 40 }}>
            <div className="loading-skeleton" style={{ width: 48, height: 48, borderRadius: '50%', margin: '0 auto' }} />
            <p style={{ marginTop: 16, color: 'var(--text-secondary)' }}>Please wait...</p>
          </div>
        )}
      </div>
    </div>
  );
}