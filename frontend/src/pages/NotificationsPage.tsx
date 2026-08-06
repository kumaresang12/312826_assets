import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_notifications, mark_notification_read, mark_all_notifications_read } from '../api-client';
import type { NotificationResponse, NotificationListParams, NotificationType } from '../types';
import { NOTIFICATION_TYPE_OPTIONS } from '../types';
const getNotificationIcon = (type: NotificationType): { icon: string; className: string } => {
  const map: Record<NotificationType, { icon: string; className: string }> = {
    lead_submitted: { icon: '📥', className: 'submitted' },
    lead_assigned: { icon: '👤', className: 'assigned' },
    assignment_confirmed: { icon: '✅', className: 'confirmed' },
  };
  return map[type] || { icon: '🔔', className: '' };
};
export default function NotificationsPage() {
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState<NotificationResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [total, setTotal] = useState(0);
  const [unreadCount, setUnreadCount] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<NotificationListParams>({ is_read: undefined, notification_type: undefined, page: 1, page_size: 20 });
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const loadNotifications = async (params: NotificationListParams) => {
    setLoading(true);
    try {
      const data = await list_notifications(params);
      setNotifications(data.items);
      setTotal(data.total);
      setUnreadCount(data.unread_count);
      setPage(data.page);
      setTotalPages(data.total_pages);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadNotifications(filters); }, [filters]);
  const handleFilterChange = (key: keyof NotificationListParams, value: string | boolean | undefined) => {
    let parsedValue: string | boolean | undefined = value;
    if (key === 'is_read' && typeof value === 'string') {
      if (value === 'true') parsedValue = true;
      else if (value === 'false') parsedValue = false;
      else parsedValue = undefined;
    }
    setFilters((prev) => ({ ...prev, [key]: parsedValue, page: 1 }));
  };
  const handlePageChange = (newPage: number) => {
    setFilters((prev) => ({ ...prev, page: newPage }));
  };
  const handleMarkAllRead = async () => {
    try {
      const result = await mark_all_notifications_read();
      setToast({ message: `Marked ${result.marked_count} notifications as read`, type: 'success' });
      loadNotifications(filters);
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    }
  };
  const handleNotificationClick = async (notification: NotificationResponse) => {
    if (!notification.is_read) {
      try {
        await mark_notification_read(notification.id);
      } catch (e) {
        console.error(e);
      }
    }
    if (notification.lead_id) {
      navigate(`/leads/${notification.lead_id}`);
    }
  };
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Notifications ({unreadCount} unread)</h1>
        <button className="btn btn-secondary" onClick={handleMarkAllRead} disabled={unreadCount === 0}>Mark All Read</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Read Status</label>
          <select className="filter-select" value={filters.is_read === undefined ? '' : String(filters.is_read)} onChange={(e) => handleFilterChange('is_read', e.target.value)}>
            <option value="">All</option>
            <option value="true">Read</option>
            <option value="false">Unread</option>
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Type</label>
          <select className="filter-select" value={filters.notification_type || ''} onChange={(e) => handleFilterChange('notification_type', e.target.value as NotificationType | undefined)}>
            <option value="">All</option>
            {NOTIFICATION_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>)}
          </select>
        </div>
      </div>
      {loading ? (
        <div className="card">Loading notifications...</div>
      ) : error ? (
        <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>
      ) : notifications.length === 0 ? (
        <div className="card empty-state">
          <div className="empty-icon">🔔</div>
          <p>No notifications</p>
        </div>
      ) : (
        <div className="card" style={{ padding: 0 }}>
          {notifications.map((n) => {
            const iconData = getNotificationIcon(n.notification_type);
            return (
              <div key={n.id} className={`notification-item ${!n.is_read ? 'unread' : ''}`} onClick={() => handleNotificationClick(n)}>
                <div className={`notification-icon ${iconData.className}`}>{iconData.icon}</div>
                <div className="notification-content">
                  <div className="notification-title">{n.title}</div>
                  <div className="notification-message">{n.message}</div>
                  <div className="notification-date">{new Date(n.created_at).toLocaleString()}</div>
                </div>
                {!n.is_read && <span className="status-dot status-dot-green" title="Unread" />}
              </div>
            );
          })}
        </div>
      )}
      {notifications.length > 0 && (
        <div className="pagination">
          <button className="pagination-btn" disabled={page <= 1} onClick={() => handlePageChange(page - 1)}>← Prev</button>
          <span className="pagination-info">Page {page} of {totalPages}</span>
          <button className="pagination-btn" disabled={page >= totalPages} onClick={() => handlePageChange(page + 1)}>Next →</button>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}