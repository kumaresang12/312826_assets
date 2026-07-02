import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { logout_teacher } from '../api-client';
export default function LogoutPage() {
  const navigate = useNavigate();
  useEffect(() => {
    const doLogout = async () => {
      try {
        await logout_teacher();
      } catch {
      } finally {
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
        navigate('/login');
      }
    };
    doLogout();
  }, [navigate]);
  return <div className="page-content">Logging out...</div>;
}