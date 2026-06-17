import { useState, useEffect } from 'react';
import { list_notifications, list_students, update_notification, delete_notification } from '../api-client';
import type { NotificationResponse, NotificationUpdate, NotificationListParams, StudentResponse } from '../types';
import { NOTIFICATION_TYPE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<NotificationResponse[]>([]);
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<NotificationListParams>({ page: 1, page_size: 20 });
  const [toast, setToast] = useState<string | null>(null);
  const loadData = async (f: NotificationListParams) => {
    setLoading(true);
    try {
      const [res, st] = await Promise.all([list_notifications(f), list_students({ page_size: 100 })]);
      setNotifications(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
      setStudents(st.items);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const formatDateTime = (d: string) => new Date(d).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  const handleToggleRead = async (n: NotificationResponse) => {
    try {
      await update_notification(n.id, { is_read: !n.is_read });
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this notification?')) return;
    try {
      await delete_notification(id);
      loadData(filters);
      setToast('Notification deleted');
    } catch (e) { setToast((e as Error).message); }
  };
  const columns: Column<NotificationResponse>[] = [
    { key: 'title', header: 'Title', render: (_, r) => <span style={{ fontWeight: r.is_read ? 'normal' : 'bold' }}>{r.title}</span> },
    { key: 'notification_type', header: 'Type', render: (_, r) => <span className={`pill pill-${r.notification_type === 'approval' ? 'success' : r.notification_type === 'rejection' ? 'error' : 'info'}`}>{r.notification_type}</span> },
    { key: 'message', header: 'Message', render: (_, r) => <span style={{ maxWidth: 300, display: 'inline-block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.message}</span> },
    { key: 'is_read', header: 'Status', render: (_, r) => <span className={`pill ${r.is_read ? 'pill-default' : 'pill-info'}`}>{r.is_read ? 'Read' : 'Unread'}</span> },
    { key: 'created_at', header: 'Date', render: (_, r) => formatDateTime(r.created_at) },
    { key: 'id', header: 'Actions', render: (_, r) => (
      <div className="actions">
        <button className="icon-btn" onClick={() => handleToggleRead(r)} title={r.is_read ? 'Mark Unread' : 'Mark Read'}>{r.is_read ? '📭' : '📬'}</button>
        <button className="icon-btn danger" onClick={() => handleDelete(r.id)} title="Delete">🗑️</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Notifications ({total})</h1>
      </div>
      <div className="filters">
        <select className="filter-select" value={filters.student_id || ''} onChange={e => setFilters(f => ({ ...f, student_id: e.target.value || undefined, page: 1 }))}>
          <option value="">All Students</option>
          {students.map(s => <option key={s.id} value={s.id}>{s.full_name}</option>)}
        </select>
        <select className="filter-select" value={filters.notification_type || ''} onChange={e => setFilters(f => ({ ...f, notification_type: e.target.value as NotificationListParams['notification_type'] || undefined, page: 1 }))}>
          <option value="">All Types</option>
          {NOTIFICATION_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
        <select className="filter-select" value={filters.is_read === undefined ? '' : String(filters.is_read)} onChange={e => setFilters(f => ({ ...f, is_read: e.target.value === '' ? undefined : e.target.value === 'true', page: 1 }))}>
          <option value="">All Status</option>
          <option value="false">Unread</option>
          <option value="true">Read</option>
        </select>
      </div>
      <div className="card">
        <DataTable data={notifications} columns={columns} loading={loading} emptyMessage="No notifications found." />
        {totalPages > 1 && (
          <div className="pagination">
            <button className="pagination-btn" disabled={page === 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
            <span className="pagination-info">Page {page} of {totalPages}</span>
            <button className="pagination-btn" disabled={page === totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
          </div>
        )}
      </div>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}