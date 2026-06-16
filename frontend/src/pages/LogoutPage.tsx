import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { logout } from '../api-client';
export default function LogoutPage() {
  const navigate = useNavigate();
  useEffect(() => {
    const doLogout = async () => {
      try {
        const refreshToken = localStorage.getItem('refresh_token');
        if (refreshToken) {
          await logout({ refresh_token: refreshToken });
        }
      } catch (e) {
        console.error(e);
      } finally {
        localStorage.clear();
        navigate('/login');
      }
    };
    doLogout();
  }, [navigate]);
  return (
    <div className="auth-container">
      <div className="auth-card">
        <div style={{ textAlign: 'center', padding: '40px' }}>
          <div style={{ fontSize: '48px', marginBottom: '16px' }}>👋</div>
          <p>Logging out...</p>
        </div>
      </div>
    </div>
  );
}