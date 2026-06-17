import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_notifications, update_notification, delete_notification, mark_all_notifications_read } from '../api-client';
import type { Notification, NotificationListParams, NotificationType } from '../types';
import { NOTIFICATION_TYPE_OPTIONS } from '../types';
const MOCK_USER_ID = '00000000-0000-0000-0000-000000000001';
export default function NotificationsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [marking, setMarking] = useState(false);
  const isReadParam = searchParams.get('is_read');
  const [filters, setFilters] = useState<NotificationListParams>({
    is_read: isReadParam === 'true' ? true : isReadParam === 'false' ? false : undefined,
    type: (searchParams.get('type') as NotificationType) || undefined,
    page: 1,
    page_size: 20,
  });
  const loadNotifications = async (params: NotificationListParams) => {
    setLoading(true);
    setError(null);
    try {
      const res = await list_notifications(params);
      setNotifications(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadNotifications(filters);
  }, [filters]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleMarkAllRead = async () => {
    setMarking(true);
    try {
      const result = await mark_all_notifications_read(MOCK_USER_ID);
      setToast(`Marked ${result.updated_count} notifications as read`);
      loadNotifications(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setMarking(false);
    }
  };
  const handleNotificationClick = async (n: Notification) => {
    if (!n.is_read) {
      try {
        await update_notification(n.id, { is_read: true });
        loadNotifications(filters);
      } catch (e) {
        console.error(e);
      }
    }
    if (n.reference_id && n.reference_type) {
      if (n.reference_type === 'document') {
        navigate(`/documents/${n.reference_id}`);
      } else if (n.reference_type === 'user') {
        navigate(`/users/${n.reference_id}`);
      }
    }
  };
  const handleDelete = async (n: Notification, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!window.confirm('Delete this notification?')) return;
    try {
      await delete_notification(n.id);
      setToast('Notification deleted');
      loadNotifications(filters);
    } catch (err) {
      setToast((err as Error).message);
    }
  };
  const getTypeIcon = (type: NotificationType) => {
    const icons: Record<NotificationType, string> = {
      document_uploaded: '📤',
      document_approved: '✅',
      document_rejected: '❌',
      user_registered: '👤',
      system: '🔔',
    };
    return icons[type];
  };
  const handleIsReadChange = (value: string) => {
    let isRead: boolean | undefined;
    if (value === 'read') isRead = true;
    else if (value === 'unread') isRead = false;
    else isRead = undefined;
    setFilters((f) => ({ ...f, is_read: isRead, page: 1 }));
  };
  const getIsReadValue = () => {
    if (filters.is_read === true) return 'read';
    if (filters.is_read === false) return 'unread';
    return '';
  };
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Notifications</h1>
        <button className="btn btn-primary" onClick={handleMarkAllRead} disabled={marking}>{marking ? 'Marking...' : 'Mark All Read'}</button>
      </div>
      <div className="filters">
        <select className="filter-select" value={getIsReadValue()} onChange={(e) => handleIsReadChange(e.target.value)}>
          <option value="">All</option>
          <option value="read">Read</option>
          <option value="unread">Unread</option>
        </select>
        <select className="filter-select" value={filters.type || ''} onChange={(e) => setFilters((f) => ({ ...f, type: e.target.value as NotificationType || undefined, page: 1 }))}>
          <option value="">All Types</option>
          {NOTIFICATION_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
        </select>
      </div>
      {error && <div className="error">{error}</div>}
      <div className="card">
        {loading ? (
          <div className="loading">Loading notifications...</div>
        ) : notifications.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">✓</div>
            <p>No notifications</p>
          </div>
        ) : (
          <>
            <div className="table-container">
              <table>
                <thead>
                  <tr>
                    <th>Type</th>
                    <th>Title</th>
                    <th>Message</th>
                    <th>Status</th>
                    <th>Created</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {notifications.map((n) => (
                    <tr key={n.id} className={`notification-row ${!n.is_read ? 'unread' : ''}`} onClick={() => handleNotificationClick(n)}>
                      <td>{getTypeIcon(n.type)} {n.type.replace('_', ' ')}</td>
                      <td>
                        {!n.is_read && <span className="unread-indicator" />}
                        {n.title}
                      </td>
                      <td>{n.message}</td>
                      <td><span className={`pill ${n.is_read ? 'pill-gray' : 'pill-blue'}`}>{n.is_read ? 'Read' : 'Unread'}</span></td>
                      <td>{new Date(n.created_at).toLocaleDateString()}</td>
                      <td>
                        <button className="icon-btn danger" onClick={(e) => handleDelete(n, e)} title="Delete">🗑️</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="pagination">
              <div className="pagination-info">Showing {notifications.length} of {total} notifications</div>
              <div className="pagination-btns">
                <button className="btn btn-secondary btn-sm" disabled={page <= 1} onClick={() => setFilters((f) => ({ ...f, page: page - 1 }))}>Previous</button>
                <button className="btn btn-secondary btn-sm" disabled={page >= totalPages} onClick={() => setFilters((f) => ({ ...f, page: page + 1 }))}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}