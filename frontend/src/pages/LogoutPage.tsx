import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { logout_user } from '../api-client';

export default function LogoutPage() {
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const performLogout = async () => {
      try {
        await logout_user();
      } catch (e) {
        console.error('Logout error:', e);
      } finally {
        navigate('/login');
      }
    };

    performLogout();
  }, [navigate]);

  if (loading) {
    return (
      <div className="auth-container">
        <div className="auth-card">
          <div style={{ textAlign: 'center' }}>
            <div className="spinner" style={{ margin: '0 auto 1rem' }}></div>
            <p>Signing out...</p>
          </div>
        </div>
      </div>
    );
  }

  return null;
}