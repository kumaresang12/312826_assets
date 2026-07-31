import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { logout_user } from '../api-client';

export default function LogoutPage() {
  const navigate = useNavigate();
  const [message, setMessage] = useState('Logging out...');

  useEffect(() => {
    const doLogout = async () => {
      try {
        await logout_user();
        localStorage.removeItem('token');
        setMessage('Logged out successfully');
        setTimeout(() => navigate('/login'), 1500);
      } catch (err) {
        setMessage((err as Error).message);
      }
    };
    doLogout();
  }, [navigate]);

  return (
    <div className="auth-container">
      <div className="card" style={{ textAlign: 'center' }}>
        <h1 className="auth-title">{message}</h1>
      </div>
    </div>
  );
}