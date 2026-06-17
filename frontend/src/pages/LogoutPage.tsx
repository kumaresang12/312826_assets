import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { logout } from '../api-client';
export default function LogoutPage() {
  const navigate = useNavigate();
  useEffect(() => {
    const doLogout = async () => {
      try {
        await logout();
      } catch {
        // ignore errors
      }
      navigate('/login');
    };
    doLogout();
  }, [navigate]);
  return (
    <div className="login-container">
      <div className="loading"><div className="spinner" />Logging out...</div>
    </div>
  );
}