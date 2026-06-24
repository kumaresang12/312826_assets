import { useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { mark_notification_read } from '../api-client';
export default function ReadPage() {
  const { notification_id } = useParams<{ notification_id: string }>();
  const navigate = useNavigate();
  useEffect(() => {
    if (!notification_id) {
      navigate('/notifications');
      return;
    }
    const markRead = async () => {
      try {
        const notification = await mark_notification_read(notification_id);
        if (notification.action_url) {
          navigate(notification.action_url);
        } else {
          navigate('/notifications');
        }
      } catch (e) {
        console.error(e);
        navigate('/notifications');
      }
    };
    markRead();
  }, [notification_id, navigate]);
  return (
    <div className="auth-container">
      <div className="auth-card" style={{ textAlign: 'center' }}>
        <div style={{ fontSize: '48px', marginBottom: '16px' }}>⏳</div>
        <h1 className="auth-title">Processing</h1>
        <p className="auth-subtitle">Please wait...</p>
      </div>
    </div>
  );
}