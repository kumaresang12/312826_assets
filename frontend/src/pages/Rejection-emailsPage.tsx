import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_rejection_emails, create_rejection_email, update_rejection_email, delete_rejection_email, list_candidates, list_email_templates } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { RejectionEmail, RejectionEmailCreate, RejectionEmailUpdate, RejectionEmailListParams, Candidate, EmailTemplate } from '../types';
import { REJECTION_EMAIL_STATUS_OPTIONS, SLA_STATUS_OPTIONS, TRIGGER_POINT_OPTIONS, EXCEPTION_TYPE_OPTIONS } from '../types';
export default function RejectionEmailsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [emails, setEmails] = useState<RejectionEmail[]>([]);
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [templates, setTemplates] = useState<EmailTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<RejectionEmailListParams>(() => ({
    status: (searchParams.get('status') as RejectionEmailListParams['status']) || undefined,
    sla_status: (searchParams.get('sla_status') as RejectionEmailListParams['sla_status']) || undefined
  }));
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<RejectionEmail | null>(null);
  const [form, setForm] = useState<RejectionEmailCreate>({
    candidate_id: '', template_id: '', trigger_point: 'DT-01', exception_type: 'none', rejection_reason: ''
  });
  const loadData = async (params: RejectionEmailListParams) => {
    setLoading(true);
    try {
      const data = await list_rejection_emails({ ...params, page });
      setEmails(data.items);
      setTotalPages(data.total_pages);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  const loadCandidatesAndTemplates = async () => {
    try {
      const [c, t] = await Promise.all([
        list_candidates({ page_size: 100 }),
        list_email_templates({ status: 'approved', page_size: 100 })
      ]);
      setCandidates(c.items);
      setTemplates(t.items);
    } catch (e) { console.error(e); }
  };
  useEffect(() => { loadData(filters); }, [filters, page]);
  useEffect(() => { loadCandidatesAndTemplates(); }, []);
  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(null), 3000); };
  const handleCreate = async () => {
    try {
      await create_rejection_email(form);
      setShowModal(false);
      showToast('Rejection email created');
      loadData(filters);
    } catch (e) { showToast((e as Error).message); }
  };
  const handleUpdate = async () => {
    if (!editItem) return;
    try {
      const updateData: RejectionEmailUpdate = {
        template_id: form.template_id,
        exception_type: form.exception_type,
        rejection_reason: form.rejection_reason,
        scheduled_at: form.scheduled_at
      };
      await update_rejection_email(editItem.id, updateData);
      setEditItem(null);
      showToast('Rejection email updated');
      loadData(filters);
    } catch (e) { showToast((e as Error).message); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this rejection email?')) return;
    try {
      await delete_rejection_email(id);
      showToast('Rejection email deleted');
      loadData(filters);
    } catch (e) { showToast((e as Error).message); }
  };
  const openEdit = (item: RejectionEmail) => {
    setEditItem(item);
    setForm({
      candidate_id: item.candidate_id,
      template_id: item.template_id,
      trigger_point: item.trigger_point,
      exception_type: item.exception_type,
      rejection_reason: item.rejection_reason,
      scheduled_at: item.scheduled_at
    });
  };
  const openCreate = () => {
    setEditItem(null);
    setForm({ candidate_id: '', template_id: '', trigger_point: 'DT-01', exception_type: 'none', rejection_reason: '' });
    setShowModal(true);
  };
  const getStatusPill = (status: string) => {
    const colors: Record<string, string> = {
      pending: 'pill-yellow', in_review: 'pill-orange', approved: 'pill-blue',
      rejected: 'pill-red', sent: 'pill-green', failed: 'pill-red'
    };
    return <span className={`pill ${colors[status] || 'pill-gray'}`}>{status.replace('_', ' ')}</span>;
  };
  const getSlaPill = (status: string) => {
    const colors: Record<string, string> = { on_track: 'pill-green', at_risk: 'pill-yellow', breached: 'pill-red' };
    return <span className={`pill ${colors[status] || 'pill-gray'}`}>{status.replace('_', ' ')}</span>;
  };
  const getExceptionPill = (type: string) => {
    if (type === 'none') return <span className="pill pill-gray">none</span>;
    return <span className="pill pill-orange">{type}</span>;
  };
  const columns: Column<RejectionEmail>[] = [
    { key: 'candidate_name', header: 'Candidate' },
    { key: 'candidate_email', header: 'Email' },
    { key: 'trigger_point', header: 'Trigger', render: (v) => <span className="pill pill-blue">{v as string}</span> },
    { key: 'exception_type', header: 'Exception', render: (v) => getExceptionPill(v as string) },
    { key: 'status', header: 'Status', render: (v) => getStatusPill(v as string) },
    { key: 'sla_status', header: 'SLA', render: (v) => getSlaPill(v as string) },
    { key: 'scheduled_at', header: 'Scheduled', render: (v) => v ? new Date(v as string).toLocaleString() : '-' },
    { key: 'created_at', header: 'Created', render: (v) => new Date(v as string).toLocaleDateString() }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Email Queue</h1>
        <div className="actions">
          <button className="btn btn-secondary" onClick={() => loadData(filters)}>🔄 Refresh</button>
          <button className="btn btn-primary" onClick={openCreate}>+ Create Email</button>
        </div>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input placeholder="Candidate name or email..." value={filters.search || ''} onChange={e => setFilters({ ...filters, search: e.target.value })} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select value={filters.status || ''} onChange={e => setFilters({ ...filters, status: (e.target.value as RejectionEmailListParams['status']) || undefined })}>
            <option value="">All</option>
            {REJECTION_EMAIL_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Exception</label>
          <select value={filters.exception_type || ''} onChange={e => setFilters({ ...filters, exception_type: (e.target.value as RejectionEmailListParams['exception_type']) || undefined })}>
            <option value="">All</option>
            {EXCEPTION_TYPE_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Trigger</label>
          <select value={filters.trigger_point || ''} onChange={e => setFilters({ ...filters, trigger_point: (e.target.value as RejectionEmailListParams['trigger_point']) || undefined })}>
            <option value="">All</option>
            {TRIGGER_POINT_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">SLA Status</label>
          <select value={filters.sla_status || ''} onChange={e => setFilters({ ...filters, sla_status: (e.target.value as RejectionEmailListParams['sla_status']) || undefined })}>
            <option value="">All</option>
            {SLA_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        {loading ? <div className="loading"><div className="spinner"></div></div> : error ? <div style={{ color: 'var(--danger)' }}>{error}</div> : (
          <DataTable data={emails} columns={columns} onRowClick={item => navigate(`/rejection-emails/${item.id}`)}
            actions={item => (
              <div className="actions">
                <button className="btn-icon" onClick={() => navigate(`/rejection-emails/${item.id}`)}>👁️</button>
                <button className="btn-icon" onClick={() => openEdit(item)}>✏️</button>
                <button className="btn-icon" onClick={() => handleDelete(item.id)}>🗑️</button>
              </div>
            )}
          />
        )}
        {totalPages > 1 && (
          <div className="pagination">
            <button className="btn btn-secondary" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Previous</button>
            <span className="pagination-info">Page {page} of {totalPages}</span>
            <button className="btn btn-secondary" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
          </div>
        )}
      </div>
      {(showModal || editItem) && (
        <div className="modal-overlay" onClick={() => { setShowModal(false); setEditItem(null); }}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editItem ? 'Edit Rejection Email' : 'Create Rejection Email'}</h3>
              <button className="btn-icon" onClick={() => { setShowModal(false); setEditItem(null); }}>✕</button>
            </div>
            <div className="modal-body">
              {!editItem && (
                <div className="form-group">
                  <label className="form-label required">Candidate</label>
                  <select className="form-input" value={form.candidate_id} onChange={e => setForm({ ...form, candidate_id: e.target.value })}>
                    <option value="">Select candidate...</option>
                    {candidates.map(c => <option key={c.id} value={c.id}>{c.name} ({c.email})</option>)}
                  </select>
                </div>
              )}
              <div className="form-group">
                <label className="form-label required">Template</label>
                <select className="form-input" value={form.template_id} onChange={e => setForm({ ...form, template_id: e.target.value })}>
                  <option value="">Select template...</option>
                  {templates.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                </select>
              </div>
              {!editItem && (
                <div className="form-group">
                  <label className="form-label required">Trigger Point</label>
                  <select className="form-input" value={form.trigger_point} onChange={e => setForm({ ...form, trigger_point: e.target.value as typeof form.trigger_point })}>
                    {TRIGGER_POINT_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              )}
              <div className="form-group">
                <label className="form-label">Exception Type</label>
                <select className="form-input" value={form.exception_type || 'none'} onChange={e => setForm({ ...form, exception_type: e.target.value as typeof form.exception_type })}>
                  {EXCEPTION_TYPE_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Rejection Reason</label>
                <textarea className="form-input" value={form.rejection_reason} onChange={e => setForm({ ...form, rejection_reason: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Scheduled At</label>
                <input className="form-input" type="datetime-local" value={form.scheduled_at?.slice(0, 16) || ''} onChange={e => setForm({ ...form, scheduled_at: e.target.value ? new Date(e.target.value).toISOString() : undefined })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => { setShowModal(false); setEditItem(null); }}>Cancel</button>
              <button className="btn btn-primary" onClick={editItem ? handleUpdate : handleCreate}>{editItem ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}