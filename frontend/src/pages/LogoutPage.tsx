import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { logout } from '../api-client';
export default function LogoutPage() {
  const navigate = useNavigate();
  useEffect(() => {
    const doLogout = async () => {
      try {
        await logout();
      } catch (e) {
        console.error(e);
      }
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      navigate('/login');
    };
    doLogout();
  }, [navigate]);
  return (
    <div className="login-container">
      <div className="login-card">
        <p style={{ textAlign: 'center' }}>Logging out...</p>
      </div>
    </div>
  );
}