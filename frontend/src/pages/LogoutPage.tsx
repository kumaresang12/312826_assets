import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../App';
import { logout_member } from '../api-client';
export default function LogoutPage() {
  const navigate = useNavigate();
  const { logout } = useAuth();
  useEffect(() => {
    const doLogout = async () => {
      try {
        await logout_member();
      } catch {
      } finally {
        logout();
        navigate('/login');
      }
    };
    doLogout();
  }, [logout, navigate]);
  return (
    <div className="loading">Logging out...</div>
  );
}