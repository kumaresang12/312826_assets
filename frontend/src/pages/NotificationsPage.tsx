import { useState, useEffect } from 'react';
import { get_notifications, mark_notification_read, mark_all_notifications_read } from '../api-client';
import type { NotificationResponse, NotificationListParams } from '../types';
export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<NotificationResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [total, setTotal] = useState(0);
  const [unreadCount, setUnreadCount] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [showUnreadOnly, setShowUnreadOnly] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [markingId, setMarkingId] = useState<string | null>(null);
  const loadNotifications = async (params: NotificationListParams = {}) => {
    setLoading(true);
    try {
      const data = await get_notifications({
        ...params,
        is_read: showUnreadOnly ? false : undefined,
        page,
        page_size: 20
      });
      setNotifications(data.items);
      setTotal(data.total);
      setUnreadCount(data.unread_count);
      setTotalPages(Math.ceil(data.total / 20));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadNotifications();
  }, [page, showUnreadOnly]);
  const handleMarkRead = async (notif: NotificationResponse) => {
    if (notif.is_read) return;
    setMarkingId(notif.id);
    try {
      const updated = await mark_notification_read(notif.id);
      setNotifications(prev => prev.map(n => n.id === notif.id ? updated : n));
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setMarkingId(null);
    }
  };
  const handleMarkAllRead = async () => {
    setMarkingAll(true);
    try {
      const result = await mark_all_notifications_read();
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
      setUnreadCount(0);
      setToast(`Marked ${result.updated_count} notifications as read`);
      setTimeout(() => setToast(null), 3000);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setMarkingAll(false);
    }
  };
  const getTypePillClass = (type: string) => {
    switch (type) {
      case 'due_reminder': return 'pill-yellow';
      case 'overdue_alert': return 'pill-red';
      case 'system': return 'pill-blue';
      case 'renewal_success': return 'pill-green';
      default: return 'pill-gray';
    }
  };
  return (
    <div>
      <h1 className="page-title">Notifications</h1>
      {toast && <div className="toast toast-success">{toast}</div>}
      {error && <div className="toast toast-error" style={{ position: 'static', marginBottom: '1rem' }}>{error}</div>}
      <div className="filters" style={{ justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <input
            type="checkbox"
            id="unreadOnly"
            checked={showUnreadOnly}
            onChange={(e) => { setShowUnreadOnly(e.target.checked); setPage(1); }}
          />
          <label htmlFor="unreadOnly" style={{ fontSize: '0.875rem' }}>Show unread only</label>
        </div>
        <button
          className="btn btn-secondary btn-sm"
          onClick={handleMarkAllRead}
          disabled={markingAll || unreadCount === 0}
        >
          {markingAll ? 'Marking...' : `Mark All as Read (${unreadCount})`}
        </button>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading">Loading notifications...</div>
        ) : notifications.length === 0 ? (
          <div className="empty-state">No notifications</div>
        ) : (
          <>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Message</th>
                  <th>Type</th>
                  <th>Status</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {notifications.map(notif => (
                  <tr
                    key={notif.id}
                    className={`notification-row ${!notif.is_read ? 'unread' : ''}`}
                    onClick={() => handleMarkRead(notif)}
                    style={{ opacity: markingId === notif.id ? 0.6 : 1 }}
                  >
                    <td>{notif.title}</td>
                    <td>{notif.message}</td>
                    <td>
                      <span className={`pill ${getTypePillClass(notif.notification_type)}`}>
                        {notif.notification_type.replace('_', ' ')}
                      </span>
                    </td>
                    <td>
                      <span className={`pill ${notif.is_read ? 'pill-gray' : 'pill-blue'}`}>
                        {notif.is_read ? 'Read' : 'Unread'}
                      </span>
                    </td>
                    <td>{new Date(notif.created_at).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {totalPages > 1 && (
              <div className="pagination">
                <button className="pagination-btn" disabled={page === 1} onClick={() => setPage(p => p - 1)}>
                  Previous
                </button>
                <span className="pagination-info">Page {page} of {totalPages} ({total} total)</span>
                <button className="pagination-btn" disabled={page === totalPages} onClick={() => setPage(p => p + 1)}>
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}