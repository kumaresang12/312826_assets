import { useEffect, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { logout_student } from '../api-client';
import { AuthContext } from '../App';

export default function LogoutPage() {
  const navigate = useNavigate();
  const { setStudent } = useContext(AuthContext);

  useEffect(() => {
    const doLogout = async () => {
      try {
        await logout_student();
      } catch {
        // Ignore errors, still redirect
      } finally {
        setStudent(null);
        navigate('/login');
      }
    };
    doLogout();
  }, [navigate, setStudent]);

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="spinner" style={{ margin: '0 auto' }}></div>
        <p style={{ textAlign: 'center', marginTop: '1rem' }}>Logging out...</p>
      </div>
    </div>
  );
}