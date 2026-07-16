import { useEffect } from 'react';
import { logout_user } from '../api-client';

export default function LogoutPage() {
  useEffect(() => {
    const performLogout = async () => {
      try {
        await logout_user();
      } catch (error) {
        console.error('Logout error:', error);
      } finally {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.href = '/login';
      }
    };
    performLogout();
  }, []);

  return (
    <div className="loading">
      <div className="spinner"></div>
      <p style={{ marginLeft: '1rem' }}>Signing out...</p>
    </div>
  );
}