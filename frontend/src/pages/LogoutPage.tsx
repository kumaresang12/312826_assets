import { useEffect, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { logout } from '../api-client';
import { AuthContext } from '../App';
export default function LogoutPage() {
  const navigate = useNavigate();
  const { setUser } = useContext(AuthContext);
  useEffect(() => {
    const performLogout = async () => {
      try {
        const refreshToken = localStorage.getItem('refresh_token');
        if (refreshToken) await logout({ refresh_token: refreshToken });
      } catch {
      } finally {
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
        setUser(null);
        navigate('/login');
      }
    };
    performLogout();
  }, [navigate, setUser]);
  return (
    <div className="auth-page">
      <div className="auth-container">
        <div className="auth-card">
          <div className="auth-header">
            <div className="auth-logo">👋</div>
            <h1 className="auth-title">Logging out...</h1>
            <p className="auth-subtitle">Please wait</p>
          </div>
        </div>
      </div>
    </div>
  );
}