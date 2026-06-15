import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_notification, mark_notification_read } from '../api-client';
import type { NotificationResponse } from '../types';

export default function MarkReadPage() {
  const { notificationId } = useParams<{ notificationId: string }>();
  const navigate = useNavigate();
  const [notification, setNotification] = useState<NotificationResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [marking, setMarking] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      if (!notificationId) return;
      try {
        const data = await get_notification(notificationId);
        setNotification(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [notificationId]);

  const handleMarkRead = async () => {
    if (!notificationId) return;
    setMarking(true);
    try {
      await mark_notification_read(notificationId);
      setToast('Marked as read');
      setTimeout(() => navigate(-1), 1500);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setMarking(false);
    }
  };

  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!notification) return <div className="error">Notification not found</div>;

  return (
    <div className="page">
      {toast && <div className="toast">{toast}</div>}
      <div className="page-header">
        <button onClick={() => navigate(-1)} className="btn btn-secondary">Back</button>
        <h1>Notification Details</h1>
      </div>
      <div className="detail-card">
        <p><strong>ID:</strong> {notification.id}</p>
        <p><strong>Customer ID:</strong> {notification.customer_id}</p>
        <p><strong>Type:</strong> {notification.notification_type}</p>
        <p><strong>Channel:</strong> {notification.channel}</p>
        <p><strong>Subject:</strong> {notification.subject}</p>
        <p><strong>Content:</strong> {notification.content}</p>
        <p><strong>Status:</strong> {notification.status}</p>
        <p><strong>Read:</strong> {notification.is_read ? 'Yes' : 'No'}</p>
      </div>
      {!notification.is_read && (
        <button onClick={handleMarkRead} disabled={marking} className="btn btn-primary">
          {marking ? 'Marking...' : 'Mark as Read'}
        </button>
      )}
    </div>
  );
}