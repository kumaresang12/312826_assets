import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { logout } from '../api-client';
import { useAuth } from '../App';
export default function LogoutPage() {
  const { setAuth, setRequiresPasswordChange } = useAuth();
  const navigate = useNavigate();
  useEffect(() => {
    const doLogout = async () => {
      try { await logout(); } catch (e) { console.error(e); }
      setAuth(null, null);
      setRequiresPasswordChange(false);
      navigate('/login');
    };
    doLogout();
  }, [setAuth, setRequiresPasswordChange, navigate]);
  return (
    <div className="login-page">
      <div className="login-card" style={{ textAlign: 'center' }}>
        <div className="loading-spinner"></div>
        <p style={{ marginTop: 16 }}>Logging out...</p>
      </div>
    </div>
  );
}