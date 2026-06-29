import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { logout_teacher } from '../api-client';

export default function LogoutPage() {
  const navigate = useNavigate();

  useEffect(() => {
    const handleLogout = async () => {
      try {
        await logout_teacher();
      } catch (err) {
        console.error('Logout error:', err);
      } finally {
        localStorage.removeItem('teacher_token');
        localStorage.removeItem('teacher_data');
        navigate('/login');
      }
    };

    handleLogout();
  }, [navigate]);

  return (
    <div className="loading">
      <span>Logging out...</span>
    </div>
  );
}