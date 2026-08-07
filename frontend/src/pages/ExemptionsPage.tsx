import { useState, useEffect } from 'react';
import { list_exemptions, list_learners, list_courses, create_exemption, update_exemption, delete_exemption } from '../api-client';
import type { Exemption, ExemptionCreate, ExemptionUpdate, ExemptionListParams, Learner, Course } from '../types';
import { EXEMPTION_TYPE_OPTIONS, EXEMPTION_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function ExemptionsPage() {
  const [exemptions, setExemptions] = useState<Exemption[]>([]);
  const [learners, setLearners] = useState<Learner[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ExemptionListParams>({ page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectItem, setRejectItem] = useState<Exemption | null>(null);
  const [form, setForm] = useState<ExemptionCreate>({ learner_id: '', course_id: '', exemption_type: 'medical', reason: '' });
  const [reviewNotes, setReviewNotes] = useState('');
  const loadData = async (p: ExemptionListParams) => {
    setLoading(true);
    try { const res = await list_exemptions(p); setExemptions(res.items); setTotal(res.total); setError(null); }
    catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { const load = async () => { try { const [l, c] = await Promise.all([list_learners({ page_size: 100 }), list_courses({ page_size: 100 })]); setLearners(l.items); setCourses(c.items); } catch {} }; load(); }, []);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const openCreate = () => { setForm({ learner_id: '', course_id: '', exemption_type: 'medical', reason: '' }); setShowModal(true); };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try { await create_exemption(form); setToast('Exemption request created'); setShowModal(false); loadData(filters); }
    catch (err) { setToast((err as Error).message); }
  };
  const handleApprove = async (item: Exemption) => {
    try { await update_exemption(item.id, { status: 'approved', reviewed_by: 'Admin' }); setToast('Exemption approved'); loadData(filters); }
    catch (err) { setToast((err as Error).message); }
  };
  const openReject = (item: Exemption) => { setRejectItem(item); setReviewNotes(''); setShowRejectModal(true); };
  const handleReject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectItem) return;
    try { await update_exemption(rejectItem.id, { status: 'rejected', reviewed_by: 'Admin', review_notes: reviewNotes }); setToast('Exemption rejected'); setShowRejectModal(false); loadData(filters); }
    catch (err) { setToast((err as Error).message); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this exemption?')) return;
    try { await delete_exemption(id); setToast('Exemption deleted'); loadData(filters); }
    catch (err) { setToast((err as Error).message); }
  };
  const statusPillClass = (s: string) => {
    const map: Record<string, string> = { pending: 'pill-yellow', approved: 'pill-green', rejected: 'pill-red', expired: 'pill-gray' };
    return `pill ${map[s] || 'pill-gray'}`;
  };
  const columns: Column<Exemption>[] = [
    { key: 'learner_name', header: 'Learner' },
    { key: 'course_name', header: 'Course' },
    { key: 'exemption_type', header: 'Type', render: v => <span className="chip">{String(v).replace(/_/g, ' ')}</span> },
    { key: 'status', header: 'Status', render: v => <span className={statusPillClass(String(v))}>{String(v)}</span> },
    { key: 'requested_at', header: 'Requested', render: v => new Date(String(v)).toLocaleDateString() },
    { key: 'expiry_date', header: 'Expiry', render: v => v ? String(v) : '-' },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Exemptions</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Request Exemption</button>
      </div>
      <div className="card">
        <div className="filters-bar">
          <select className="filter-select" value={filters.exemption_type || ''} onChange={e => setFilters(f => ({ ...f, exemption_type: e.target.value as Exemption['exemption_type'] || undefined, page: 1 }))}>
            <option value="">All Types</option>
            {EXEMPTION_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>)}
          </select>
          <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as Exemption['status'] || undefined, page: 1 }))}>
            <option value="">All Statuses</option>
            {EXEMPTION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        {loading ? <div className="loading">Loading...</div> : error ? <p className="text-danger">{error}</p> : exemptions.length === 0 ? (
          <div className="empty-state"><p>No exemptions found.</p><button className="btn btn-primary" onClick={openCreate}>Request Exemption</button></div>
        ) : (
          <>
            <DataTable data={exemptions} columns={columns} keyField="id" actions={row => (
              <>
                {row.status === 'pending' && <button className="btn btn-sm btn-success" onClick={() => handleApprove(row)}>Approve</button>}
                {row.status === 'pending' && <button className="btn btn-sm btn-danger" onClick={() => openReject(row)}>Reject</button>}
                <button className="icon-btn danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
              </>
            )} />
            <div className="pagination">
              <div className="pagination-info">Showing {exemptions.length} of {total}</div>
              <div className="pagination-controls">
                <select className="filter-select" value={filters.page_size} onChange={e => setFilters(f => ({ ...f, page_size: Number(e.target.value), page: 1 }))}>
                  {[10, 20, 50].map(n => <option key={n} value={n}>{n} per page</option>)}
                </select>
                <button className="btn btn-sm btn-secondary" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Prev</button>
                <span>Page {filters.page}</span>
                <button className="btn btn-sm btn-secondary" disabled={exemptions.length < (filters.page_size || 20)} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Request Exemption</h2>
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
                <label className="form-label required">Course</label>
                <select className="form-select" value={form.course_id} onChange={e => setForm(f => ({ ...f, course_id: e.target.value }))} required>
                  <option value="">Select course...</option>
                  {courses.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Exemption Type</label>
                <select className="form-select" value={form.exemption_type} onChange={e => setForm(f => ({ ...f, exemption_type: e.target.value as Exemption['exemption_type'] }))} required>
                  {EXEMPTION_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Reason</label>
                <textarea className="form-textarea" value={form.reason} onChange={e => setForm(f => ({ ...f, reason: e.target.value }))} required />
              </div>
              <div className="form-group">
                <label className="form-label">Expiry Date</label>
                <input className="form-input" type="date" value={form.expiry_date || ''} onChange={e => setForm(f => ({ ...f, expiry_date: e.target.value || null }))} />
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Submit Request</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {showRejectModal && rejectItem && (
        <div className="modal-overlay" onClick={() => setShowRejectModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Reject Exemption</h2>
              <button className="modal-close" onClick={() => setShowRejectModal(false)}>&times;</button>
            </div>
            <form className="modal-body" onSubmit={handleReject}>
              <p>Reject exemption request for {rejectItem.learner_name}?</p>
              <div className="form-group">
                <label className="form-label">Review Notes</label>
                <textarea className="form-textarea" value={reviewNotes} onChange={e => setReviewNotes(e.target.value)} placeholder="Reason for rejection..." />
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowRejectModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-danger">Reject</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}