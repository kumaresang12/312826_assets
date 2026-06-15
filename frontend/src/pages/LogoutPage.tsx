import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { logout } from '../api-client';
export default function LogoutPage() {
  const navigate = useNavigate();
  useEffect(() => {
    const doLogout = async () => {
      try { await logout(); } catch {}
      navigate('/login');
    };
    doLogout();
  }, [navigate]);
  return (
    <div className="loading-container">
      <div className="loading-spinner" />
    </div>
  );
}