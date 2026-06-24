import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { logout_user } from '../api-client';
export default function LogoutPage() {
  const navigate = useNavigate();
  useEffect(() => {
    const doLogout = async () => {
      try {
        await logout_user();
      } catch (e) {
        console.error(e);
      }
      localStorage.removeItem('access_token');
      navigate('/login');
    };
    doLogout();
  }, [navigate]);
  return (
    <div className="auth-container">
      <div className="auth-card" style={{ textAlign: 'center' }}>
        <div style={{ fontSize: '48px', marginBottom: '16px' }}>👋</div>
        <h1 className="auth-title">Logging Out</h1>
        <p className="auth-subtitle">Please wait...</p>
      </div>
    </div>
  );
}