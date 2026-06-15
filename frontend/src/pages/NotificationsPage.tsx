import { useState, useEffect } from 'react';
import { list_notifications, mark_notification_read, mark_all_notifications_read } from '../api-client';
import type { Notification, NotificationListParams } from '../types';
export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<NotificationListParams>({ user_id: 'current-user-id', page: 1, page_size: 20 });
  const [totalPages, setTotalPages] = useState(1);
  const userId = 'current-user-id';
  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await list_notifications(filters);
        setNotifications(res.items);
        setTotalPages(res.total_pages || 1);
        setError(null);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [filters]);
  const handleMarkRead = async (id: string) => {
    try {
      const updated = await mark_notification_read(id);
      setNotifications(notifications.map(n => n.id === id ? updated : n));
      setToast('Marked as read');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleMarkAllRead = async () => {
    try {
      await mark_all_notifications_read(userId);
      setNotifications(notifications.map(n => ({ ...n, is_read: true })));
      setToast('All marked as read');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">{error}</div>;
  return (
    <div className="page">
      {toast && <div className="toast">{toast}</div>}
      <div className="page-header">
        <h1>Notifications</h1>
        <button onClick={handleMarkAllRead}>Mark All Read</button>
      </div>
      <div className="filters">
        <select value={filters.is_read !== undefined ? String(filters.is_read) : ''} onChange={(e) => setFilters({ ...filters, is_read: e.target.value === '' ? undefined : e.target.value === 'true', page: 1 })}>
          <option value="">All</option>
          <option value="false">Unread</option>
          <option value="true">Read</option>
        </select>
      </div>
      {notifications.length === 0 ? (
        <div className="empty">No notifications.</div>
      ) : (
        <ul className="notification-list">
          {notifications.map(n => (
            <li key={n.id} className={n.is_read ? 'read' : 'unread'}>
              <div className="notification-content">
                <strong>{n.title}</strong>
                <p>{n.message}</p>
                <span className="notification-time">{new Date(n.created_at).toLocaleString()}</span>
              </div>
              {!n.is_read && <button onClick={() => handleMarkRead(n.id)}>Mark Read</button>}
            </li>
          ))}
        </ul>
      )}
      <div className="pagination">
        <button disabled={(filters.page || 1) <= 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Previous</button>
        <span>Page {filters.page || 1} of {totalPages}</span>
        <button disabled={(filters.page || 1) >= totalPages} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
      </div>
    </div>
  );
}