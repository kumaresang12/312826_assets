import { useState, useEffect } from 'react';
import { list_notifications, mark_notification_read, mark_all_notifications_read } from '../api-client';
import type { NotificationResponse, NotificationListParams } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function NotificationsPage() {
  const [data, setData] = useState<NotificationResponse[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<NotificationListParams>({ page: 1, page_size: 20 });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [toast, setToast] = useState<string | null>(null);
  const load = async () => {
    setLoading(true);
    try {
      const res = await list_notifications(filters);
      setData(res.items); setTotal(res.total); setTotalPages(res.total_pages);
      setUnreadCount(res.unread_count);
    } catch (e) { setToast((e as Error).message); } finally { setLoading(false); }
  };
  useEffect(() => { load(); }, [filters]);
  const handleMarkRead = async (item: NotificationResponse) => { try { await mark_notification_read(item.id); load(); } catch (e) { setToast((e as Error).message); } };
  const handleMarkAllRead = async () => { try { await mark_all_notifications_read({ user_id: filters.user_id || '' }); setToast('All marked as read'); load(); } catch (e) { setToast((e as Error).message); } };
  const columns: Column<NotificationResponse>[] = [
    { key: 'created_at', header: 'Time', render: v => new Date(String(v)).toLocaleString() },
    { key: 'notification_type', header: 'Type' },
    { key: 'title', header: 'Title' },
    { key: 'message', header: 'Message', render: v => String(v).substring(0, 50) + (String(v).length > 50 ? '...' : '') },
    { key: 'is_read', header: 'Read', render: v => v ? 'Yes' : 'No' },
  ];
  return (
    <div className="page">
      <div className="page-header"><h1>Notifications</h1><span className="badge">{unreadCount} unread</span>{unreadCount > 0 && <button className="btn btn-secondary" onClick={handleMarkAllRead}>Mark All Read</button>}</div>
      <div className="filters">
        <select value={filters.is_read === undefined ? '' : String(filters.is_read)} onChange={e => setFilters({ ...filters, is_read: e.target.value === '' ? undefined : e.target.value === 'true', page: 1 })}><option value="">All</option><option value="false">Unread</option><option value="true">Read</option></select>
      </div>
      {loading ? <div className="loading">Loading...</div> : data.length === 0 ? <div className="empty-state">No notifications found.</div> : <DataTable<NotificationResponse> data={data} columns={columns} actions={row => (!row.is_read && <button className="btn btn-secondary btn-sm" onClick={() => handleMarkRead(row)}>Mark Read</button>)} />}
      <div className="pagination">
        <span>Total: {total}</span>
        <button disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Prev</button>
        <span>Page {filters.page} of {totalPages}</span>
        <button disabled={filters.page === totalPages} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
      </div>
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}