import { useState, useEffect } from 'react';
import { list_notifications, mark_notification_read, mark_all_notifications_read } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { NotificationResponse, NotificationListParams } from '../types';

const CURRENT_USER_ID = '00000000-0000-0000-0000-000000000001';

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<NotificationResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<NotificationListParams>({ user_id: CURRENT_USER_ID });
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    loadNotifications();
  }, [filters, page]);

  const loadNotifications = async () => {
    setLoading(true);
    try {
      const res = await list_notifications({ ...filters, page, page_size: 20 });
      setNotifications(res.items);
      setTotalPages(res.meta.total_pages);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };

  const handleMarkRead = async (n: NotificationResponse) => {
    try {
      await mark_notification_read(n.id);
      loadNotifications();
    } catch (e) { setToast((e as Error).message); }
  };

  const handleMarkAllRead = async () => {
    try {
      await mark_all_notifications_read(CURRENT_USER_ID);
      setToast('All notifications marked as read');
      loadNotifications();
    } catch (e) { setToast((e as Error).message); }
  };

  const columns: Column<NotificationResponse>[] = [
    { key: 'title', header: 'Title', render: (v, r) => (
      <span style={{ fontWeight: r.is_read ? 400 : 600 }}>{String(v)}</span>
    )},
    { key: 'message', header: 'Message', render: v => v ? String(v).substring(0, 80) + '...' : '-' },
    { key: 'type', header: 'Type' },
    { key: 'created_at', header: 'Date', render: v => new Date(String(v)).toLocaleString() },
    { key: 'is_read', header: 'Status', render: v => v ? <span className="pill pill-completed">Read</span> : <span className="pill pill-todo">Unread</span> },
    { key: 'id', header: 'Actions', render: (_, r) => !r.is_read ? (
      <button className="btn btn-secondary btn-sm" onClick={e => { e.stopPropagation(); handleMarkRead(r); }}>Mark Read</button>
    ) : null }
  ];

  return (
    <div>
      <div className="page-header">
        <h2 className="page-header-title">Notifications</h2>
        <button className="btn btn-secondary" onClick={handleMarkAllRead}>Mark All Read</button>
      </div>
      <div className="filter-bar">
        <select className="filter-input" value={filters.is_read === undefined ? '' : String(filters.is_read)} onChange={e => setFilters({ ...filters, is_read: e.target.value === '' ? undefined : e.target.value === 'true' })}>
          <option value="">All</option>
          <option value="false">Unread</option>
          <option value="true">Read</option>
        </select>
      </div>
      {loading ? (
        <div className="loading-spinner">Loading...</div>
      ) : notifications.length === 0 ? (
        <div className="empty-state">No notifications found.</div>
      ) : (
        <DataTable<NotificationResponse> data={notifications} columns={columns} />
      )}
      <div className="pagination">
        <button className="btn btn-secondary" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Previous</button>
        <span>Page {page} of {totalPages}</span>
        <button className="btn btn-secondary" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
      </div>
      {toast && <div className="toast">{toast}<button className="toast-close" onClick={() => setToast(null)}>×</button></div>}
    </div>
  );
}