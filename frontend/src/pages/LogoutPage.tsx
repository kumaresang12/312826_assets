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
        // ignore
      }
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      navigate('/login');
    };
    doLogout();
  }, [navigate]);
  return <div className="loading">Logging out...</div>;
}