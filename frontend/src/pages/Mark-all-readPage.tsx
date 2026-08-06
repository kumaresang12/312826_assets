import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { mark_all_notifications_read } from '../api-client';
export default function MarkAllReadPage() {
  const navigate = useNavigate();
  const [message, setMessage] = useState('Marking all notifications as read...');
  useEffect(() => {
    const markAll = async () => {
      try {
        const result = await mark_all_notifications_read();
        setMessage(`Marked ${result.marked_count} notifications as read. Redirecting...`);
        setTimeout(() => navigate('/notifications'), 1500);
      } catch (e) {
        setMessage(`Error: ${(e as Error).message}`);
        setTimeout(() => navigate('/notifications'), 2000);
      }
    };
    markAll();
  }, [navigate]);
  return <div className="card">{message}</div>;
}