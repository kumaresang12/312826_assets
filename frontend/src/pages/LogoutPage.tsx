import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../App';
import { logout_user } from '../api-client';
export default function LogoutPage() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  useEffect(() => {
    const doLogout = async () => {
      try {
        await logout_user();
      } catch (e) {
        console.error(e);
      }
      logout();
      navigate('/login');
    };
    doLogout();
  }, [logout, navigate]);
  return <div className="loading">Logging out...</div>;
}