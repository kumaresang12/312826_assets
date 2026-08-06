import { useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { mark_notification_read } from '../api-client';
export default function ReadPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  useEffect(() => {
    const markRead = async () => {
      if (!id) return;
      try {
        const notification = await mark_notification_read(id);
        if (notification.lead_id) {
          navigate(`/leads/${notification.lead_id}`);
        } else {
          navigate('/notifications');
        }
      } catch (e) {
        console.error(e);
        navigate('/notifications');
      }
    };
    markRead();
  }, [id, navigate]);
  return <div className="card">Marking notification as read...</div>;
}