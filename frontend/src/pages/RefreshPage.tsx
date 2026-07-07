import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { refresh_token } from '../api-client';

export default function RefreshPage() {
  const [status, setStatus] = useState('Refreshing session...');
  const navigate = useNavigate();

  useEffect(() => {
    const refreshSession = async () => {
      try {
        const refreshTokenValue = localStorage.getItem('refresh_token');
        if (!refreshTokenValue) {
          throw new Error('No refresh token found');
        }
        
        const response = await refresh_token({ refresh_token: refreshTokenValue });
        localStorage.setItem('access_token', response.access_token);
        
        setStatus('Session refreshed successfully');
        setTimeout(() => navigate('/courses'), 1000);
      } catch (err) {
        setStatus('Failed to refresh session');
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
        setTimeout(() => navigate('/login'), 2000);
      }
    };

    refreshSession();
  }, [navigate]);

  return (
    <div className="login-container">
      <div className="login-form">
        <h1 className="login-title">Student Portal</h1>
        <div className="loading">{status}</div>
      </div>
    </div>
  );
}