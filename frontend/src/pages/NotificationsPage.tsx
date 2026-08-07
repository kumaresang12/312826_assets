import { useState, useEffect } from 'react';
import { list_notifications, list_learners, list_assignments, create_notification, get_notification } from '../api-client';
import type { Notification, NotificationCreate, NotificationListParams, Learner, Assignment } from '../types';
import { CHANNEL_OPTIONS, NOTIFICATION_STATUS_OPTIONS, TEMPLATE_TYPE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [learners, setLearners] = useState<Learner[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<NotificationListParams>({ page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [detailItem, setDetailItem] = useState<Notification | null>(null);
  const [form, setForm] = useState<NotificationCreate>({ learner_id: '', channel: 'email', template_type: 'initial_assignment', subject: '', content: '' });
  const loadData = async (p: NotificationListParams) => {
    setLoading(true);
    try { const res = await list_notifications(p); setNotifications(res.items); setTotal(res.total); setError(null); }
    catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { const load = async () => { try { const [l, a] = await Promise.all([list_learners({ page_size: 100 }), list_assignments({ page_size: 100 })]); setLearners(l.items); setAssignments(a.items); } catch {} }; load(); }, []);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const openCreate = () => { setForm({ learner_id: '', channel: 'email', template_type: 'initial_assignment', subject: '', content: '' }); setShowModal(true); };
  const openDetail = async (item: Notification) => {
    try { const full = await get_notification(item.id); setDetailItem(full); setShowDetailModal(true); }
    catch (err) { setToast((err as Error).message); }
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try { await create_notification(form); setToast('Notification sent'); setShowModal(false); loadData(filters); }
    catch (err) { setToast((err as Error).message); }
  };
  const statusPillClass = (s: string) => {
    const map: Record<string, string> = { pending: 'pill-yellow', sent: 'pill-blue', delivered: 'pill-green', failed: 'pill-red', suppressed: 'pill-gray' };
    return `pill ${map[s] || 'pill-gray'}`;
  };
  const columns: Column<Notification>[] = [
    { key: 'learner_name', header: 'Learner' },
    { key: 'channel', header: 'Channel', render: v => <span className="chip">{String(v)}</span> },
    { key: 'template_type', header: 'Template', render: v => <span className="chip">{String(v).replace(/_/g, ' ')}</span> },
    { key: 'subject', header: 'Subject' },
    { key: 'status', header: 'Status', render: v => <span className={statusPillClass(String(v))}>{String(v)}</span> },
    { key: 'sent_at', header: 'Sent At', render: v => v ? new Date(String(v)).toLocaleString() : '-' },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Notifications</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Send Notification</button>
      </div>
      <div className="card">
        <div className="filters-bar">
          <select className="filter-select" value={filters.channel || ''} onChange={e => setFilters(f => ({ ...f, channel: e.target.value as Notification['channel'] || undefined, page: 1 }))}>
            <option value="">All Channels</option>
            {CHANNEL_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
          <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as Notification['status'] || undefined, page: 1 }))}>
            <option value="">All Statuses</option>
            {NOTIFICATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          <select className="filter-select" value={filters.template_type || ''} onChange={e => setFilters(f => ({ ...f, template_type: e.target.value as Notification['template_type'] || undefined, page: 1 }))}>
            <option value="">All Templates</option>
            {TEMPLATE_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>)}
          </select>
        </div>
        {loading ? <div className="loading">Loading...</div> : error ? <p className="text-danger">{error}</p> : notifications.length === 0 ? (
          <div className="empty-state"><p>No notifications found.</p><button className="btn btn-primary" onClick={openCreate}>Send First Notification</button></div>
        ) : (
          <>
            <DataTable data={notifications} columns={columns} keyField="id" actions={row => (
              <button className="btn btn-sm btn-secondary" onClick={() => openDetail(row)}>View</button>
            )} />
            <div className="pagination">
              <div className="pagination-info">Showing {notifications.length} of {total}</div>
              <div className="pagination-controls">
                <select className="filter-select" value={filters.page_size} onChange={e => setFilters(f => ({ ...f, page_size: Number(e.target.value), page: 1 }))}>
                  {[10, 20, 50].map(n => <option key={n} value={n}>{n} per page</option>)}
                </select>
                <button className="btn btn-sm btn-secondary" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Prev</button>
                <span>Page {filters.page}</span>
                <button className="btn btn-sm btn-secondary" disabled={notifications.length < (filters.page_size || 20)} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Send Notification</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <form className="modal-body" onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label required">Learner</label>
                <select className="form-select" value={form.learner_id} onChange={e => setForm(f => ({ ...f, learner_id: e.target.value }))} required>
                  <option value="">Select learner...</option>
                  {learners.map(l => <option key={l.id} value={l.id}>{l.first_name} {l.last_name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Assignment (optional)</label>
                <select className="form-select" value={form.assignment_id || ''} onChange={e => setForm(f => ({ ...f, assignment_id: e.target.value || null }))}>
                  <option value="">None</option>
                  {assignments.map(a => <option key={a.id} value={a.id}>{a.course_name} - {a.learner_name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Channel</label>
                <select className="form-select" value={form.channel} onChange={e => setForm(f => ({ ...f, channel: e.target.value as Notification['channel'] }))} required>
                  {CHANNEL_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Template Type</label>
                <select className="form-select" value={form.template_type} onChange={e => setForm(f => ({ ...f, template_type: e.target.value as Notification['template_type'] }))} required>
                  {TEMPLATE_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Subject</label>
                <input className="form-input" value={form.subject} onChange={e => setForm(f => ({ ...f, subject: e.target.value }))} required />
              </div>
              <div className="form-group">
                <label className="form-label required">Content</label>
                <textarea className="form-textarea" value={form.content} onChange={e => setForm(f => ({ ...f, content: e.target.value }))} required style={{ minHeight: '120px' }} />
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Send</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {showDetailModal && detailItem && (
        <div className="modal-overlay" onClick={() => setShowDetailModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Notification Details</h2>
              <button className="modal-close" onClick={() => setShowDetailModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="detail-grid">
                <div className="detail-item"><div className="detail-label">Learner</div><div className="detail-value">{detailItem.learner_name}</div></div>
                <div className="detail-item"><div className="detail-label">Channel</div><div className="detail-value">{detailItem.channel}</div></div>
                <div className="detail-item"><div className="detail-label">Template</div><div className="detail-value">{detailItem.template_type.replace(/_/g, ' ')}</div></div>
                <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value"><span className={statusPillClass(detailItem.status)}>{detailItem.status}</span></div></div>
                <div className="detail-item"><div className="detail-label">Sent At</div><div className="detail-value">{detailItem.sent_at ? new Date(detailItem.sent_at).toLocaleString() : '-'}</div></div>
                <div className="detail-item"><div className="detail-label">Delivered At</div><div className="detail-value">{detailItem.delivered_at ? new Date(detailItem.delivered_at).toLocaleString() : '-'}</div></div>
              </div>
              <div className="form-group" style={{ marginTop: '1rem' }}>
                <div className="detail-label">Subject</div>
                <div className="detail-value">{detailItem.subject}</div>
              </div>
              <div className="form-group">
                <div className="detail-label">Content</div>
                <div className="detail-value" style={{ whiteSpace: 'pre-wrap', background: 'var(--bg-primary)', padding: '0.75rem', borderRadius: 'var(--radius)' }}>{detailItem.content}</div>
              </div>
              {detailItem.failure_reason && (
                <div className="form-group">
                  <div className="detail-label">Failure Reason</div>
                  <div className="detail-value text-danger">{detailItem.failure_reason}</div>
                </div>
              )}
              <div className="form-actions">
                <button className="btn btn-secondary" onClick={() => setShowDetailModal(false)}>Close</button>
              </div>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}