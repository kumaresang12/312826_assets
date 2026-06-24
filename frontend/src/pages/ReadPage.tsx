import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { mark_notification_read, get_notifications } from '../api-client';
import type { NotificationResponse } from '../types';
export default function ReadPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [notification, setNotification] = useState<NotificationResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const updated = await mark_notification_read(id);
        setNotification(updated);
      } catch (err) {
        setError((err as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  if (loading) return <div className="loading">Processing...</div>;
  if (error) return <div className="toast toast-error" style={{ position: 'static' }}>{error}</div>;
  return (
    <div>
      <h1 className="page-title">Notification Marked as Read</h1>
      <div className="card" style={{ maxWidth: 500 }}>
        {notification && (
          <div>
            <h3>{notification.title}</h3>
            <p style={{ color: 'var(--color-text-muted)', marginBottom: '1rem' }}>{notification.message}</p>
            <p style={{ fontSize: '0.875rem', color: 'var(--color-text-muted)' }}>
              Status: <span className="pill pill-gray">Read</span>
            </p>
          </div>
        )}
        <div className="actions">
          <button className="btn btn-secondary" onClick={() => navigate('/notifications')}>
            Back to Notifications
          </button>
        </div>
      </div>
    </div>
  );
}