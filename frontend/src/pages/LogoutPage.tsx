import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { logout } from '../api-client';
export default function LogoutPage() {
  const navigate = useNavigate();
  useEffect(() => {
    const doLogout = async () => {
      try {
        const refreshToken = localStorage.getItem('refresh_token');
        await logout({ refresh_token: refreshToken || undefined });
      } catch {
      } finally {
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
        navigate('/login');
      }
    };
    doLogout();
  }, [navigate]);
  return (
    <div className="auth-container">
      <div className="auth-card">
        <div className="auth-header">
          <div className="auth-logo">A</div>
          <h1 className="auth-title">Logging out...</h1>
        </div>
        <div style={{ textAlign: 'center', padding: 40 }}>
          <div className="loading-skeleton" style={{ width: 48, height: 48, borderRadius: '50%', margin: '0 auto' }} />
        </div>
      </div>
    </div>
  );
}