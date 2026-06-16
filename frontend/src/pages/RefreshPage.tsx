import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { refresh_token } from '../api-client';
export default function RefreshPage() {
  const navigate = useNavigate();
  useEffect(() => {
    const refreshTokenValue = localStorage.getItem('refresh_token');
    if (refreshTokenValue) {
      refresh_token({ refresh_token: refreshTokenValue })
        .then((tokens) => {
          localStorage.setItem('access_token', tokens.access_token);
          localStorage.setItem('refresh_token', tokens.refresh_token);
          navigate('/dashboard');
        })
        .catch(() => {
          localStorage.removeItem('access_token');
          localStorage.removeItem('refresh_token');
          navigate('/login');
        });
    } else {
      navigate('/login');
    }
  }, [navigate]);
  return (
    <div className="auth-page">
      <div className="auth-container">
        <div className="auth-card">
          <div className="auth-header">
            <div className="auth-logo">⏳</div>
            <h1 className="auth-title">Refreshing Session...</h1>
            <p className="auth-subtitle">Please wait</p>
          </div>
        </div>
      </div>
    </div>
  );
}