import { useState, useEffect } from 'react';
import { list_notifications, mark_notification_read, mark_all_notifications_read } from '../api-client';
import type { NotificationResponse, NotificationListParams } from '../types';
import { NOTIFICATION_TYPE_OPTIONS } from '../types';

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<NotificationResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<NotificationListParams>({});
  const [markingAll, setMarkingAll] = useState(false);

  const load = async (params: NotificationListParams) => {
    setLoading(true);
    try {
      const data = await list_notifications(params);
      setNotifications(data.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(filters);
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const handleMarkRead = async (id: string) => {
    try {
      const updated = await mark_notification_read(id);
      setNotifications(n => n.map(notif => notif.id === id ? updated : notif));
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleMarkAllRead = async () => {
    setMarkingAll(true);
    try {
      await mark_all_notifications_read();
      setNotifications(n => n.map(notif => ({ ...notif, is_read: true })));
      setToast('All notifications marked as read');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setMarkingAll(false);
    }
  };

  const getTypePill = (type: string) => {
    const map: Record<string, string> = {
      status_change: 'pill-blue', assignment: 'pill-yellow', sla_warning: 'pill-red',
      decision: 'pill-green', document_required: 'pill-orange'
    };
    return <span className={`pill ${map[type] || 'pill-gray'}`}>{type.replace('_', ' ')}</span>;
  };

  const formatDateTime = (date: string) => new Date(date).toLocaleString('en-US');

  const unreadCount = notifications.filter(n => !n.is_read).length;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Notifications {unreadCount > 0 && <span className="pill pill-red">{unreadCount} unread</span>}</h1>
        <button className="btn btn-secondary" onClick={handleMarkAllRead} disabled={markingAll || unreadCount === 0}>
          {markingAll ? 'Marking...' : 'Mark All Read'}
        </button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Read Status</label>
          <select
            value={filters.is_read === undefined ? '' : String(filters.is_read)}
            onChange={e => setFilters(f => ({ ...f, is_read: e.target.value === '' ? undefined : e.target.value === 'true' }))}
          >
            <option value="">All</option>
            <option value="false">Unread</option>
            <option value="true">Read</option>
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Type</label>
          <select
            value={filters.notification_type || ''}
            onChange={e => setFilters(f => ({ ...f, notification_type: e.target.value as NotificationListParams['notification_type'] || undefined }))}
          >
            <option value="">All</option>
            {NOTIFICATION_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading">Loading notifications...</div>
        ) : error ? (
          <div className="card-body"><p>Error: {error}</p></div>
        ) : notifications.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">🔔</div>
            <p>No notifications found.</p>
          </div>
        ) : (
          notifications.map(notif => (
            <div
              key={notif.id}
              className={`notification-item ${notif.is_read ? '' : 'unread'}`}
              onClick={() => !notif.is_read && handleMarkRead(notif.id)}
            >
              <div className="notification-header">
                <span className="notification-title">{notif.title}</span>
                <span className="notification-time">{formatDateTime(notif.created_at)}</span>
              </div>
              <div className="notification-message">{notif.message}</div>
              <div style={{ marginTop: '0.5rem' }}>
                {getTypePill(notif.notification_type)}
              </div>
            </div>
          ))
        )}
      </div>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}