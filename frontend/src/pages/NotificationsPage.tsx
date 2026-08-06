import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_notifications, mark_notification_read, mark_all_notifications_read } from '../api-client';
import type { NotificationResponse, NotificationListParams, NotificationType } from '../types';
import { NOTIFICATION_TYPE_OPTIONS } from '../types';
const MOCK_USER_ID = '00000000-0000-0000-0000-000000000001';
const formatDate = (dateStr: string) => {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / (1000 * 60));
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  return date.toLocaleDateString();
};
const getTypePill = (type: NotificationType) => {
  const colors: Record<NotificationType, string> = {
    application_submitted: 'pill-blue',
    document_validated: 'pill-green',
    review_started: 'pill-yellow',
    info_requested: 'pill-orange',
    decision_made: 'pill-green'
  };
  return <span className={`pill ${colors[type]}`}>{type.replace('_', ' ')}</span>;
};
export default function NotificationsPage() {
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState<NotificationResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<NotificationListParams>({ recipient_id: MOCK_USER_ID, page: 1, page_size: 20 });
  const [isReadFilter, setIsReadFilter] = useState<string>('all');
  const [markingAll, setMarkingAll] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  useEffect(() => {
    loadData();
  }, [filters, isReadFilter]);
  const loadData = async () => {
    setLoading(true);
    try {
      const params: NotificationListParams = { ...filters };
      if (isReadFilter === 'read') params.is_read = true;
      else if (isReadFilter === 'unread') params.is_read = false;
      const res = await list_notifications(params);
      setNotifications(res.items);
      setTotal(res.total);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const handleRowClick = async (notification: NotificationResponse) => {
    if (!notification.is_read) {
      try {
        await mark_notification_read(notification.id);
        setNotifications(prev => prev.map(n => n.id === notification.id ? { ...n, is_read: true } : n));
      } catch (e) {
        showToast((e as Error).message, 'error');
      }
    }
    if (notification.application_id) {
      navigate(`/applications/${notification.application_id}`);
    }
  };
  const handleMarkAllRead = async () => {
    setMarkingAll(true);
    try {
      const result = await mark_all_notifications_read(MOCK_USER_ID);
      showToast(`${result.updated_count} notifications marked as read`, 'success');
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setMarkingAll(false);
    }
  };
  const columns: Column<NotificationResponse>[] = [
    { key: 'notification_type', header: 'Type', render: v => getTypePill(v as NotificationType) },
    { key: 'title', header: 'Title' },
    { key: 'message', header: 'Message', render: v => <span style={{ maxWidth: '300px', display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{String(v)}</span> },
    { key: 'is_read', header: 'Read', render: v => v ? <span style={{ color: 'var(--gray-400)' }}>Read</span> : <span className="pill pill-blue">New</span> },
    { key: 'created_at', header: 'Time', render: v => formatDate(v as string) }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Notifications</h1>
        <button className="btn btn-primary" onClick={handleMarkAllRead} disabled={markingAll}>
          {markingAll ? 'Marking...' : 'Mark All Read'}
        </button>
      </div>
      <div className="card" style={{ marginBottom: '1rem' }}>
        <div className="filters-bar">
          <div className="filter-group">
            <label className="filter-label">Status</label>
            <select value={isReadFilter} onChange={e => { setIsReadFilter(e.target.value); setFilters({ ...filters, page: 1 }); }}>
              <option value="all">All</option>
              <option value="unread">Unread</option>
              <option value="read">Read</option>
            </select>
          </div>
          <div className="filter-group">
            <label className="filter-label">Type</label>
            <select value={filters.notification_type || ''} onChange={e => setFilters({ ...filters, notification_type: e.target.value as NotificationType || undefined, page: 1 })}>
              <option value="">All Types</option>
              {NOTIFICATION_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
            </select>
          </div>
        </div>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading"><div className="spinner"></div>Loading notifications...</div>
        ) : (
          <>
            <DataTable data={notifications} columns={columns} onRowClick={handleRowClick} rowClassName={n => `notification-row ${!n.is_read ? 'unread' : ''}`} emptyMessage="No notifications" />
            <div className="pagination">
              <div className="pagination-info">Showing {notifications.length} of {total} notifications</div>
              <div className="pagination-buttons">
                <button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Previous</button>
                <button className="btn btn-secondary btn-sm" disabled={notifications.length < (filters.page_size || 20)} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}