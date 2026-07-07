import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { logout_user } from '../api-client';

export default function LogoutPage() {
  const [status, setStatus] = useState('Signing out...');
  const navigate = useNavigate();

  useEffect(() => {
    const performLogout = async () => {
      try {
        await logout_user();
        setStatus('Signed out successfully');
      } catch (err) {
        setStatus('Signed out (with errors)');
      } finally {
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
        setTimeout(() => navigate('/login'), 1000);
      }
    };

    performLogout();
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