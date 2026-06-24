import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { mark_all_notifications_read } from '../api-client';
export default function ReadAllPage() {
  const navigate = useNavigate();
  useEffect(() => {
    const markAllRead = async () => {
      try {
        await mark_all_notifications_read();
        navigate('/notifications', { state: { message: 'All notifications marked as read' } });
      } catch (e) {
        console.error(e);
        navigate('/notifications');
      }
    };
    markAllRead();
  }, [navigate]);
  return (
    <div className="auth-container">
      <div className="auth-card" style={{ textAlign: 'center' }}>
        <div style={{ fontSize: '48px', marginBottom: '16px' }}>⏳</div>
        <h1 className="auth-title">Marking All Read</h1>
        <p className="auth-subtitle">Please wait...</p>
      </div>
    </div>
  );
}