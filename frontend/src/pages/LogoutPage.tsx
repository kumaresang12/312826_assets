import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { logout_user } from '../api-client';
export default function LogoutPage() {
  const navigate = useNavigate();
  useEffect(() => {
    const performLogout = async () => {
      const token = localStorage.getItem('session_token');
      if (token) {
        try {
          await logout_user({ session_token: token });
        } catch { /* ignore */ }
      }
      localStorage.removeItem('session_token');
      localStorage.removeItem('user_id');
      localStorage.removeItem('profile_id');
      navigate('/login');
    };
    performLogout();
  }, [navigate]);
  return (
    <div className="auth-container">
      <div className="auth-card">
        <p style={{ textAlign: 'center' }}>Logging out...</p>
      </div>
    </div>
  );
}