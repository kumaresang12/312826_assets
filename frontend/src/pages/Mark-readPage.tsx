import { useState, useEffect } from 'react';
import { mark_notification_read } from '../api-client';

export default function MarkReadPage() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleMarkRead = async (notificationId: string) => {
    setLoading(true);
    setError(null);
    try {
      await mark_notification_read(notificationId);
      setToast('Notification marked as read');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Mark Notification as Read</h1>
        <p className="page-subtitle">Update notification read status</p>
      </div>

      {error && (
        <div className="toast toast-error" style={{ position: 'static', margin: '0 0 1rem 0' }}>
          {error}
        </div>
      )}

      {toast && (
        <div className="toast toast-success">
          {toast}
        </div>
      )}

      <div className="card">
        <div className="card-content">
          <div className="empty-state">
            <p>Use the Notifications page to mark notifications as read</p>
          </div>
        </div>
      </div>
    </div>
  );
}