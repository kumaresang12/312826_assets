import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { logout_student } from '../api-client';
export default function LogoutPage() {
  const navigate = useNavigate();
  useEffect(() => {
    const doLogout = async () => {
      try {
        await logout_student();
      } catch (e) {
        console.error(e);
      } finally {
        localStorage.removeItem('access_token');
        localStorage.removeItem('student_id');
        navigate('/login');
      }
    };
    doLogout();
  }, [navigate]);
  return (
    <div className="auth-container">
      <div className="auth-card text-center">
        <div className="spinner" style={{ margin: '0 auto', width: '40px', height: '40px' }}></div>
        <p style={{ marginTop: '1rem' }}>Logging out...</p>
      </div>
    </div>
  );
}