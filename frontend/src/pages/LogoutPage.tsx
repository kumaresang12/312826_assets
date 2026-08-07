import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { logout } from '../api-client';

export default function LogoutPage() {
  const navigate = useNavigate();
  useEffect(() => {
    const doLogout = async () => {
      try { await logout(); } catch (e) { console.error(e); }
      localStorage.removeItem('user');
      localStorage.removeItem('token');
      navigate('/login');
    };
    doLogout();
  }, [navigate]);
  return <div style={{ padding: 40, textAlign: 'center' }}>Logging out...</div>;
}