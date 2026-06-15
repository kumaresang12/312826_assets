import { useState, useEffect } from 'react';
import { list_notifications, create_notification, delete_notification, resend_notification } from '../api-client';
import type { NotificationResponse, NotificationListParams, NotificationCreateRequest, NotificationType, NotificationStatus } from '../types';
import { NOTIFICATION_TYPE_OPTIONS, NOTIFICATION_STATUS_OPTIONS, RECIPIENT_TYPE_OPTIONS, CHANNEL_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<NotificationResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<NotificationListParams>({});
  const [showModal, setShowModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedNotification, setSelectedNotification] = useState<NotificationResponse | null>(null);
  const [form, setForm] = useState<NotificationCreateRequest>({
    type: 'absence',
    recipient_type: 'parent',
    recipient_id: '',
    title: '',
    message: '',
    channel: 'email'
  });
  const [resending, setResending] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const loadNotifications = async () => {
    setLoading(true);
    try {
      const res = await list_notifications({ ...filters, page, page_size: 20 });
      setNotifications(res.items);
      setTotalPages(res.meta.total_pages);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadNotifications(); }, [filters, page]);

  const handleCreate = async () => {
    try {
      await create_notification(form);
      setToast('Notification created');
      setShowModal(false);
      loadNotifications();
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleResend = async (id: string) => {
    setResending(id);
    try {
      await resend_notification(id);
      setToast('Notification queued for resend');
      loadNotifications();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setResending(null);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this notification?')) return;
    try {
      await delete_notification(id);
      setToast('Notification deleted');
      loadNotifications();
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const columns: Column<NotificationResponse>[] = [
    { key: 'created_at', header: 'Created', render: v => new Date(String(v)).toLocaleDateString() },
    { key: 'type', header: 'Type', render: v => <span className="badge badge-blue">{String(v)}</span> },
    { key: 'recipient_name', header: 'Recipient' },
    { key: 'student_name', header: 'Student', render: v => String(v || '-') },
    { key: 'title', header: 'Title', render: v => <span className="truncate" style={{ maxWidth: '200px', display: 'block' }}>{String(v)}</span> },
    { key: 'channel', header: 'Channel' },
    { key: 'status', header: 'Status', render: v => {
      const colors: Record<string, string> = { pending: 'badge-yellow', sent: 'badge-green', failed: 'badge-red', read: 'badge-gray' };
      return <span className={`badge ${colors[String(v)] || 'badge-gray'}`}>{String(v)}</span>;
    }},
    { key: 'sent_at', header: 'Sent', render: v => v ? new Date(String(v)).toLocaleString() : '-' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="table-actions">
        <button className="btn btn-ghost btn-sm" onClick={() => { setSelectedNotification(row); setShowDetailModal(true); }}>👁️</button>
        {row.status === 'failed' && (
          <button className="btn btn-ghost btn-sm" onClick={() => handleResend(row.id)} disabled={resending === row.id}>
            {resending === row.id ? '...' : '🔄'}
          </button>
        )}
        <button className="btn btn-ghost btn-sm" onClick={() => handleDelete(row.id)}>🗑️</button>
      </div>
    )}
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Notifications</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ New Notification</button>
      </div>
      <div className="filters-bar">
        <select value={filters.type || ''} onChange={e => setFilters({ ...filters, type: (e.target.value || undefined) as NotificationType | undefined })} className="form-select">
          <option value="">All Types</option>
          {NOTIFICATION_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
        <select value={filters.status || ''} onChange={e => setFilters({ ...filters, status: (e.target.value || undefined) as NotificationStatus | undefined })} className="form-select">
          <option value="">All Statuses</option>
          {NOTIFICATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      {loading ? (
        <div className="loading-spinner">Loading...</div>
      ) : notifications.length === 0 ? (
        <div className="empty-state">No notifications found.</div>
      ) : (
        <>
          <DataTable<NotificationResponse> data={notifications} columns={columns} keyField="id" />
          <div className="pagination">
            <button disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Previous</button>
            <span>Page {page} of {totalPages}</span>
            <button disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
          </div>
        </>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Create Notification</h2>
              <button className="btn btn-ghost" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <label className="form-label">Type *
                <select value={form.type} onChange={e => setForm({ ...form, type: e.target.value as NotificationCreateRequest['type'] })} className="form-select">
                  {NOTIFICATION_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </label>
              <label className="form-label">Recipient Type *
                <select value={form.recipient_type} onChange={e => setForm({ ...form, recipient_type: e.target.value as NotificationCreateRequest['recipient_type'] })} className="form-select">
                  {RECIPIENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </label>
              <label className="form-label">Recipient ID *
                <input type="text" value={form.recipient_id} onChange={e => setForm({ ...form, recipient_id: e.target.value })} className="form-input" required />
              </label>
              <label className="form-label">Student ID (optional)
                <input type="text" value={form.student_id || ''} onChange={e => setForm({ ...form, student_id: e.target.value || undefined })} className="form-input" />
              </label>
              <label className="form-label">Title *
                <input type="text" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} className="form-input" required />
              </label>
              <label className="form-label">Message *
                <textarea value={form.message} onChange={e => setForm({ ...form, message: e.target.value })} className="form-textarea" required />
              </label>
              <label className="form-label">Channel *
                <select value={form.channel} onChange={e => setForm({ ...form, channel: e.target.value as NotificationCreateRequest['channel'] })} className="form-select">
                  {CHANNEL_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </label>
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate}>Create</button>
            </div>
          </div>
        </div>
      )}
      {showDetailModal && selectedNotification && (
        <div className="modal-overlay" onClick={() => setShowDetailModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Notification Details</h2>
              <button className="btn btn-ghost" onClick={() => setShowDetailModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="detail-row"><strong>ID:</strong> {selectedNotification.id}</div>
              <div className="detail-row"><strong>Type:</strong> {selectedNotification.type}</div>
              <div className="detail-row"><strong>Recipient:</strong> {selectedNotification.recipient_name} ({selectedNotification.recipient_type})</div>
              <div className="detail-row"><strong>Student:</strong> {selectedNotification.student_name || '-'}</div>
              <div className="detail-row"><strong>Title:</strong> {selectedNotification.title}</div>
              <div className="detail-row"><strong>Message:</strong> {selectedNotification.message}</div>
              <div className="detail-row"><strong>Channel:</strong> {selectedNotification.channel}</div>
              <div className="detail-row"><strong>Status:</strong> {selectedNotification.status}</div>
              <div className="detail-row"><strong>Created:</strong> {new Date(selectedNotification.created_at).toLocaleString()}</div>
              <div className="detail-row"><strong>Sent:</strong> {selectedNotification.sent_at ? new Date(selectedNotification.sent_at).toLocaleString() : '-'}</div>
              <div className="detail-row"><strong>Read:</strong> {selectedNotification.read_at ? new Date(selectedNotification.read_at).toLocaleString() : '-'}</div>
              {selectedNotification.error_message && <div className="detail-row"><strong>Error:</strong> {selectedNotification.error_message}</div>}
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setShowDetailModal(false)}>Close</button>
            </div>
          </div>
        </div>
      )}
      {toast && (
        <div className="toast" onClick={() => setToast(null)}>{toast}</div>
      )}
    </div>
  );
}