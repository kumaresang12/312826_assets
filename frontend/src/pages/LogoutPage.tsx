import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { admin_logout } from '../api-client';
export default function LogoutPage() {
  const navigate = useNavigate();
  useEffect(() => {
    const doLogout = async () => {
      try {
        await admin_logout();
      } catch {
        // ignore
      }
      navigate('/admin');
    };
    doLogout();
  }, [navigate]);
  return (
    <div style={{ padding: '2rem', textAlign: 'center' }}>
      <span className="loading-spinner"></span>
      <p style={{ marginTop: '1rem' }}>Logging out...</p>
    </div>
  );
}