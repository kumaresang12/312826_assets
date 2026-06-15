import { useState, useEffect } from 'react';
import { list_notifications, mark_notification_read } from '../api-client';
import type { NotificationResponse, NotificationListParams } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<NotificationResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<NotificationListParams>({ user_id: '' });
  const columns: Column<NotificationResponse>[] = [
    { key: 'id', header: 'ID' },
    { key: 'type', header: 'Type' },
    { key: 'message', header: 'Message' },
    { key: 'is_read', header: 'Read', render: (v) => (v ? 'Yes' : 'No') },
    { key: 'created_at', header: 'Created At' }
  ];
  useEffect(() => {
    if (!filters.user_id) return;
    const load = async () => {
      setLoading(true);
      try {
        const res = await list_notifications(filters);
        setNotifications(res.items);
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
      await mark_notification_read(id);
      setToast('Marked as read');
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n));
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  return (
    <div className="page">
      <h1>Notifications</h1>
      {toast && <div className="toast">{toast}</div>}
      <div className="filters">
        <input
          type="text"
          placeholder="User ID"
          value={filters.user_id}
          onChange={e => setFilters({ ...filters, user_id: e.target.value })}
        />
        <select value={filters.is_read === undefined ? '' : String(filters.is_read)} onChange={e => setFilters({ ...filters, is_read: e.target.value === '' ? undefined : e.target.value === 'true' })}>
          <option value="">All</option>
          <option value="true">Read</option>
          <option value="false">Unread</option>
        </select>
      </div>
      {error && <div className="error">{error}</div>}
      {loading ? <div className="loading">Loading...</div> : (
        notifications.length === 0 ? <div className="empty">No notifications found.</div> : (
          <div>
            <DataTable data={notifications} columns={columns} />
            <div className="actions">
              {notifications.filter(n => !n.is_read).map(n => (
                <button key={n.id} onClick={() => handleMarkRead(n.id)}>Mark {n.id} Read</button>
              ))}
            </div>
          </div>
        )
      )}
    </div>
  );
}