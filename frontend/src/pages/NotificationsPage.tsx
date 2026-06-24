import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_notifications, mark_notification_read, mark_all_notifications_read } from '../api-client';
import type { NotificationResponse, NotificationListParams, NotificationStatus } from '../types';
import { NOTIFICATION_STATUS_OPTIONS } from '../types';
export default function NotificationsPage() {
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState<NotificationResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [total, setTotal] = useState(0);
  const [unreadCount, setUnreadCount] = useState(0);
  const [filters, setFilters] = useState<NotificationListParams>({ status: 'all', page: 1, page_size: 20 });
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    const loadNotifications = async () => {
      setLoading(true);
      try {
        const data = await get_notifications(filters);
        setNotifications(data.items);
        setTotal(data.total);
        setUnreadCount(data.unread_count);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    loadNotifications();
  }, [filters]);
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);
  const handleNotificationClick = async (notification: NotificationResponse) => {
    if (!notification.is_read) {
      try {
        await mark_notification_read(notification.id);
        setNotifications(prev => prev.map(n => n.id === notification.id ? { ...n, is_read: true } : n));
        setUnreadCount(prev => Math.max(0, prev - 1));
      } catch (e) {
        console.error(e);
      }
    }
    if (notification.action_url) {
      navigate(notification.action_url);
    }
  };
  const handleMarkAllRead = async () => {
    try {
      await mark_all_notifications_read();
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
      setUnreadCount(0);
      setToast('All notifications marked as read');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const formatTime = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleString();
  };
  const totalPages = Math.ceil(total / (filters.page_size || 20));
  if (error) {
    return <div className="message-box error">{error}</div>;
  }
  return (
    <div className="card">
      <div className="card-header">
        <div>
          <h3 className="card-title">Notifications</h3>
          <div style={{ fontSize: '14px', color: 'var(--color-text-secondary)', marginTop: '4px' }}>
            {unreadCount} unread • {total} total
          </div>
        </div>
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
          <select className="form-input" style={{ width: 'auto' }} value={filters.status || 'all'} onChange={e => setFilters(prev => ({ ...prev, status: e.target.value as NotificationStatus, page: 1 }))}>
            {NOTIFICATION_STATUS_OPTIONS.map(s => (
              <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>
            ))}
          </select>
          {unreadCount > 0 && (
            <button className="btn btn-secondary" onClick={handleMarkAllRead}>Mark All Read</button>
          )}
        </div>
      </div>
      <div className="card-body" style={{ padding: 0 }}>
        {loading ? (
          <div style={{ padding: '40px', textAlign: 'center' }}>Loading...</div>
        ) : notifications.length === 0 ? (
          <div style={{ padding: '60px 20px', textAlign: 'center', color: 'var(--color-text-secondary)' }}>
            <div style={{ fontSize: '48px', marginBottom: '16px' }}>📭</div>
            <div>No notifications found</div>
          </div>
        ) : (
          <div>
            {notifications.map(n => (
              <div key={n.id} className={`notification-item ${!n.is_read ? 'unread' : ''}`} onClick={() => handleNotificationClick(n)} style={{ cursor: n.action_url ? 'pointer' : 'default' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                  <div className="notification-title">
                    <span className={`pill pill-${n.type}`} style={{ marginRight: '10px' }}>{n.type.replace('_', ' ')}</span>
                    {n.title}
                    {!n.is_read && <span style={{ width: '8px', height: '8px', background: 'var(--color-primary)', borderRadius: '50%', display: 'inline-block', marginLeft: '8px' }}></span>}
                  </div>
                </div>
                <div className="notification-message">{n.message}</div>
                <div className="notification-time">{formatTime(n.created_at)}</div>
                {n.action_url && (
                  <div style={{ marginTop: '8px', fontSize: '13px', color: 'var(--color-primary)' }}>
                    Click to view →
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
        {totalPages > 1 && (
          <div style={{ padding: '16px 20px', borderTop: '1px solid var(--color-border)', display: 'flex', justifyContent: 'center', gap: '8px' }}>
            <button className="btn btn-secondary" disabled={filters.page === 1} onClick={() => setFilters(prev => ({ ...prev, page: (prev.page || 1) - 1 }))} style={{ padding: '8px 16px' }}>
              Previous
            </button>
            <span style={{ padding: '8px 16px', color: 'var(--color-text-secondary)' }}>
              Page {filters.page} of {totalPages}
            </span>
            <button className="btn btn-secondary" disabled={filters.page === totalPages} onClick={() => setFilters(prev => ({ ...prev, page: (prev.page || 1) + 1 }))} style={{ padding: '8px 16px' }}>
              Next
            </button>
          </div>
        )}
      </div>
      {toast && <div className="toast success">{toast}</div>}
    </div>
  );
}