import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { mark_notification_read } from '../api-client';
export default function ReadPage() {
  const { notificationId } = useParams<{ notificationId: string }>();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (!notificationId) return;
    const mark = async () => {
      try {
        await mark_notification_read(notificationId);
        navigate('/notifications');
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    mark();
  }, [notificationId, navigate]);
  if (loading) return <div className="loading">Marking as read...</div>;
  if (error) return <div className="error">{error}</div>;
  return null;
}