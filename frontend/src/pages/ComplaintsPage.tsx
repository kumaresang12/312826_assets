import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_complaints, create_complaint, get_complaint, update_complaint, delete_complaint, analyze_complaint, resolve_complaint, escalate_complaint, list_customers } from '../api-client';
import type { ComplaintResponse, ComplaintCreate, ComplaintUpdate, ComplaintListParams, CustomerResponse, ResolutionAction, EscalationAction } from '../types';
import { COMPLAINT_STATUS_OPTIONS, PRIORITY_OPTIONS, CHANNEL_OPTIONS, APPROVAL_TIER_OPTIONS, RESOLUTION_TYPE_OPTIONS } from '../types';
export default function ComplaintsPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const [items, setItems] = useState<ComplaintResponse[]>([]);
  const [customers, setCustomers] = useState<CustomerResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<ComplaintListParams>({ page: 1, page_size: 20 });
  const [showCreate, setShowCreate] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [showResolve, setShowResolve] = useState(false);
  const [showEscalate, setShowEscalate] = useState(false);
  const [selected, setSelected] = useState<ComplaintResponse | null>(null);
  const [detail, setDetail] = useState<ComplaintResponse | null>(null);
  const [processing, setProcessing] = useState<string | null>(null);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [form, setForm] = useState<ComplaintCreate>({ customer_id: '', channel: 'email', subject: '', description: '' });
  const [editForm, setEditForm] = useState<ComplaintUpdate>({});
  const [resolveForm, setResolveForm] = useState<ResolutionAction>({ resolution_type: 'refund', resolution_summary: '' });
  const [escalateForm, setEscalateForm] = useState<EscalationAction>({ reason: '' });
  const showToast = (msg: string, type: 'success' | 'error') => { setToast({ msg, type }); setTimeout(() => setToast(null), 3000); };
  const loadData = async () => {
    setLoading(true);
    try { const [res, c] = await Promise.all([list_complaints(filters), list_customers({ page_size: 100 })]); setItems(res.items); setTotal(res.total); setCustomers(c.items); }
    catch (e) { showToast((e as Error).message, 'error'); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, [filters]);
  useEffect(() => { if (id) get_complaint(id).then(setDetail).catch(e => showToast(e.message, 'error')); else setDetail(null); }, [id]);
  const handleCreate = async () => { try { await create_complaint(form); setShowCreate(false); loadData(); showToast('Complaint created', 'success'); } catch (e) { showToast((e as Error).message, 'error'); } };
  const handleUpdate = async () => { if (!selected) return; try { await update_complaint(selected.id, editForm); setShowEdit(false); loadData(); if (id) get_complaint(id).then(setDetail); showToast('Updated', 'success'); } catch (e) { showToast((e as Error).message, 'error'); } };
  const handleDelete = async (item: ComplaintResponse) => { if (!window.confirm('Delete?')) return; try { await delete_complaint(item.id); loadData(); showToast('Deleted', 'success'); } catch (e) { showToast((e as Error).message, 'error'); } };
  const handleAnalyze = async (item: ComplaintResponse) => {
    setProcessing(item.id);
    try { await analyze_complaint(item.id); loadData(); if (id) get_complaint(id).then(setDetail); showToast('Analysis started', 'success'); }
    catch (e) { showToast((e as Error).message, 'error'); }
    finally { setProcessing(null); }
  };
  const handleResolve = async () => { if (!selected) return; try { await resolve_complaint(selected.id, resolveForm); setShowResolve(false); loadData(); if (id) get_complaint(id).then(setDetail); showToast('Resolved', 'success'); } catch (e) { showToast((e as Error).message, 'error'); } };
  const handleEscalate = async () => { if (!selected) return; try { await escalate_complaint(selected.id, escalateForm); setShowEscalate(false); loadData(); if (id) get_complaint(id).then(setDetail); showToast('Escalated', 'success'); } catch (e) { showToast((e as Error).message, 'error'); } };
  const openEdit = (item: ComplaintResponse) => { setSelected(item); setEditForm({ subject: item.subject, description: item.description, priority: item.priority }); setShowEdit(true); };
  const openResolve = (item: ComplaintResponse) => { setSelected(item); setResolveForm({ resolution_type: 'refund', resolution_summary: '' }); setShowResolve(true); };
  const openEscalate = (item: ComplaintResponse) => { setSelected(item); setEscalateForm({ reason: '' }); setShowEscalate(true); };
  const priorityPill = (p: string) => <span className={`pill ${p === 'low' ? 'pill-gray' : p === 'medium' ? 'pill-info' : p === 'high' ? 'pill-orange' : 'pill-danger'}`}>{p}</span>;
  const statusPill = (s: string) => <span className={`pill ${s === 'new' ? 'pill-info' : s === 'resolved' || s === 'closed' ? 'pill-success' : s === 'escalated' ? 'pill-danger' : 'pill-warning'}`}>{s.replace(/_/g, ' ')}</span>;
  const columns: Column<ComplaintResponse>[] = [
    { key: 'ticket_number', header: 'Ticket #' },
    { key: 'customer_name', header: 'Customer' },
    { key: 'channel', header: 'Channel' },
    { key: 'subject', header: 'Subject' },
    { key: 'priority', header: 'Priority', render: v => priorityPill(String(v)) },
    { key: 'status', header: 'Status', render: v => statusPill(String(v)) },
    { key: 'impact_amount', header: 'Impact', render: v => `$${Number(v).toLocaleString()}` },
    { key: 'sla_deadline', header: 'SLA', render: v => v ? new Date(String(v)).toLocaleString() : '-' },
    { key: 'id', header: 'Actions', render: (_, r) => (
      <div style={{ display: 'flex', gap: '8px' }} onClick={e => e.stopPropagation()}>
        <button className="btn btn-sm btn-secondary" onClick={() => openEdit(r)}>✏️</button>
        <button className="btn btn-sm btn-danger" onClick={() => handleDelete(r)}>🗑️</button>
      </div>
    )}
  ];
  if (id && detail) {
    return (
      <div>
        <div className="page-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <button className="btn btn-secondary" onClick={() => navigate('/complaints')}>← Back</button>
            <h1 className="page-title">Complaint {detail.ticket_number}</h1>
            {statusPill(detail.status)}
            {priorityPill(detail.priority)}
          </div>
          <div className="actions-bar">
            <button className="btn btn-primary" onClick={() => handleAnalyze(detail)} disabled={processing === detail.id}>
              {processing === detail.id ? '⏳ Analyzing...' : '🔍 Analyze'}
            </button>
            <button className="btn btn-success" onClick={() => openResolve(detail)}>✅ Resolve</button>
            <button className="btn btn-warning" onClick={() => openEscalate(detail)}>⬆️ Escalate</button>
            <button className="btn btn-secondary" onClick={() => openEdit(detail)}>✏️ Edit</button>
          </div>
        </div>
        <div className="detail-layout">
          <div className="detail-main">
            <div className="detail-section">
              <div className="detail-section-title">Complaint Details</div>
              <div className="detail-row"><span className="detail-label">Subject</span><span className="detail-value">{detail.subject}</span></div>
              <div className="detail-row"><span className="detail-label">Description</span><span className="detail-value" style={{ whiteSpace: 'pre-wrap' }}>{detail.description}</span></div>
              <div className="detail-row"><span className="detail-label">Customer</span><span className="detail-value">{detail.customer_name} ({detail.customer_email})</span></div>
              <div className="detail-row"><span className="detail-label">Channel</span><span className="detail-value">{detail.channel}</span></div>
              <div className="detail-row"><span className="detail-label">Impact Amount</span><span className="detail-value">${detail.impact_amount.toLocaleString()}</span></div>
              <div className="detail-row"><span className="detail-label">Order Reference</span><span className="detail-value">{detail.order_reference || '-'}</span></div>
            </div>
            <div className="detail-section">
              <div className="detail-section-title">Analysis Results</div>
              <div className="detail-row"><span className="detail-label">Sentiment</span><span className="detail-value">{detail.sentiment_label || '-'} ({detail.sentiment_score?.toFixed(2) ?? '-'})</span></div>
              <div className="detail-row"><span className="detail-label">Intent</span><span className="detail-value">{detail.intent_category || '-'}</span></div>
              <div className="detail-row"><span className="detail-label">Root Cause</span><span className="detail-value">{detail.root_cause || '-'}</span></div>
            </div>
            {detail.resolution && (
              <div className="detail-section">
                <div className="detail-section-title">Resolution</div>
                <div className="detail-row"><span className="detail-label">Type</span><span className="detail-value">{detail.resolution_type}</span></div>
                <div className="detail-row"><span className="detail-label">Summary</span><span className="detail-value">{detail.resolution}</span></div>
                <div className="detail-row"><span className="detail-label">Compensation</span><span className="detail-value">{detail.compensation_amount ? `$${detail.compensation_amount}` : '-'}</span></div>
              </div>
            )}
          </div>
          <div className="detail-sidebar">
            <div className="detail-section">
              <div className="detail-section-title">Status</div>
              <div className="detail-row"><span className="detail-label">Status</span>{statusPill(detail.status)}</div>
              <div className="detail-row"><span className="detail-label">Priority</span>{priorityPill(detail.priority)}</div>
              <div className="detail-row"><span className="detail-label">Approval Tier</span><span className="pill pill-primary">{detail.approval_tier}</span></div>
              <div className="detail-row"><span className="detail-label">SLA Deadline</span><span className="detail-value">{detail.sla_deadline ? new Date(detail.sla_deadline).toLocaleString() : '-'}</span></div>
              <div className="detail-row"><span className="detail-label">Assigned To</span><span className="detail-value">{detail.assigned_to_name || '-'}</span></div>
            </div>
            <div className="detail-section">
              <div className="detail-section-title">Risk Flags</div>
              <div className="detail-row"><span className="detail-label">Legal Risk</span><span className="detail-value">{detail.has_legal_risk ? '⚠️ Yes' : 'No'}</span></div>
              <div className="detail-row"><span className="detail-label">Safety Risk</span><span className="detail-value">{detail.has_safety_risk ? '⚠️ Yes' : 'No'}</span></div>
            </div>
            <div className="detail-section">
              <div className="detail-section-title">Timestamps</div>
              <div className="detail-row"><span className="detail-label">Created</span><span className="detail-value">{new Date(detail.created_at).toLocaleString()}</span></div>
              <div className="detail-row"><span className="detail-label">First Response</span><span className="detail-value">{detail.first_response_at ? new Date(detail.first_response_at).toLocaleString() : '-'}</span></div>
              <div className="detail-row"><span className="detail-label">Resolved</span><span className="detail-value">{detail.resolved_at ? new Date(detail.resolved_at).toLocaleString() : '-'}</span></div>
            </div>
          </div>
        </div>
        {toast && <div className={`toast toast-${toast.type}`}>{toast.msg}</div>}
        {showEdit && <Modal title="Edit Complaint" onClose={() => setShowEdit(false)} onSubmit={handleUpdate}>
          <div className="form-group"><label className="form-label">Subject</label><input className="form-input" value={editForm.subject ?? ''} onChange={e => setEditForm({ ...editForm, subject: e.target.value })} /></div>
          <div className="form-group"><label className="form-label">Description</label><textarea className="form-input textarea" value={editForm.description ?? ''} onChange={e => setEditForm({ ...editForm, description: e.target.value })} /></div>
          <div className="form-group"><label className="form-label">Priority</label><select className="form-input" value={editForm.priority ?? ''} onChange={e => setEditForm({ ...editForm, priority: e.target.value as any })}>{PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}</select></div>
        </Modal>}
        {showResolve && <Modal title="Resolve Complaint" onClose={() => setShowResolve(false)} onSubmit={handleResolve}>
          <div className="form-group"><label className="form-label">Resolution Type<span className="required">*</span></label><select className="form-input" value={resolveForm.resolution_type} onChange={e => setResolveForm({ ...resolveForm, resolution_type: e.target.value as any })}>{RESOLUTION_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}</select></div>
          <div className="form-group"><label className="form-label">Summary<span className="required">*</span></label><textarea className="form-input textarea" value={resolveForm.resolution_summary} onChange={e => setResolveForm({ ...resolveForm, resolution_summary: e.target.value })} /></div>
          <div className="form-group"><label className="form-label">Compensation Amount</label><input type="number" className="form-input" value={resolveForm.compensation_amount ?? ''} onChange={e => setResolveForm({ ...resolveForm, compensation_amount: Number(e.target.value) || undefined })} /></div>
        </Modal>}
        {showEscalate && <Modal title="Escalate Complaint" onClose={() => setShowEscalate(false)} onSubmit={handleEscalate}>
          <div className="form-group"><label className="form-label">Reason<span className="required">*</span></label><textarea className="form-input textarea" value={escalateForm.reason} onChange={e => setEscalateForm({ ...escalateForm, reason: e.target.value })} /></div>
          <div className="form-group"><label className="form-label">Target Tier</label><select className="form-input" value={escalateForm.target_tier ?? ''} onChange={e => setEscalateForm({ ...escalateForm, target_tier: e.target.value as any || undefined })}><option value="">Auto</option>{APPROVAL_TIER_OPTIONS.filter(t => t !== 'autonomous').map(t => <option key={t} value={t}>{t}</option>)}</select></div>
        </Modal>}
      </div>
    );
  }
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Complaints</h1>
        <button className="btn btn-primary" onClick={() => { setForm({ customer_id: '', channel: 'email', subject: '', description: '' }); setShowCreate(true); }}>+ Add Complaint</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group"><label className="filter-label">Search</label><input className="input" placeholder="Ticket # or subject" value={filters.search ?? ''} onChange={e => setFilters({ ...filters, search: e.target.value, page: 1 })} /></div>
        <div className="filter-group"><label className="filter-label">Status</label><select className="input" value={filters.status ?? ''} onChange={e => setFilters({ ...filters, status: e.target.value as any || undefined, page: 1 })}><option value="">All</option>{COMPLAINT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}</select></div>
        <div className="filter-group"><label className="filter-label">Priority</label><select className="input" value={filters.priority ?? ''} onChange={e => setFilters({ ...filters, priority: e.target.value as any || undefined, page: 1 })}><option value="">All</option>{PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}</select></div>
        <div className="filter-group"><label className="filter-label">Channel</label><select className="input" value={filters.channel ?? ''} onChange={e => setFilters({ ...filters, channel: e.target.value as any || undefined, page: 1 })}><option value="">All</option>{CHANNEL_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}</select></div>
        <div className="filter-group"><label className="filter-label">Tier</label><select className="input" value={filters.approval_tier ?? ''} onChange={e => setFilters({ ...filters, approval_tier: e.target.value as any || undefined, page: 1 })}><option value="">All</option>{APPROVAL_TIER_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}</select></div>
      </div>
      <div className="card">
        <DataTable data={items} columns={columns} loading={loading} onRowClick={r => navigate(`/complaints/${r.id}`)} emptyMessage="No complaints found." />
        <div className="pagination">
          <div className="pagination-info">Showing {items.length} of {total}</div>
          <div className="pagination-buttons">
            <button className="btn btn-sm btn-secondary" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page ?? 1) - 1 })}>Prev</button>
            <button className="btn btn-sm btn-secondary" disabled={items.length < (filters.page_size ?? 20)} onClick={() => setFilters({ ...filters, page: (filters.page ?? 1) + 1 })}>Next</button>
          </div>
        </div>
      </div>
      {toast && <div className={`toast toast-${toast.type}`}>{toast.msg}</div>}
      {showCreate && <Modal title="Create Complaint" onClose={() => setShowCreate(false)} onSubmit={handleCreate}>
        <div className="form-group"><label className="form-label">Customer<span className="required">*</span></label><select className="form-input" value={form.customer_id} onChange={e => setForm({ ...form, customer_id: e.target.value })}><option value="">Select</option>{customers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
        <div className="form-group"><label className="form-label">Channel<span className="required">*</span></label><select className="form-input" value={form.channel} onChange={e => setForm({ ...form, channel: e.target.value as any })}>{CHANNEL_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}</select></div>
        <div className="form-group"><label className="form-label">Subject<span className="required">*</span></label><input className="form-input" value={form.subject} onChange={e => setForm({ ...form, subject: e.target.value })} /></div>
        <div className="form-group"><label className="form-label">Description<span className="required">*</span></label><textarea className="form-input textarea" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} /></div>
        <div className="form-group"><label className="form-label">Impact Amount</label><input type="number" className="form-input" value={form.impact_amount ?? 0} onChange={e => setForm({ ...form, impact_amount: Number(e.target.value) })} /></div>
        <div className="form-row">
          <label className="form-checkbox"><input type="checkbox" checked={form.has_legal_risk ?? false} onChange={e => setForm({ ...form, has_legal_risk: e.target.checked })} />Legal Risk</label>
          <label className="form-checkbox"><input type="checkbox" checked={form.has_safety_risk ?? false} onChange={e => setForm({ ...form, has_safety_risk: e.target.checked })} />Safety Risk</label>
        </div>
      </Modal>}
      {showEdit && <Modal title="Edit Complaint" onClose={() => setShowEdit(false)} onSubmit={handleUpdate}>
        <div className="form-group"><label className="form-label">Subject</label><input className="form-input" value={editForm.subject ?? ''} onChange={e => setEditForm({ ...editForm, subject: e.target.value })} /></div>
        <div className="form-group"><label className="form-label">Priority</label><select className="form-input" value={editForm.priority ?? ''} onChange={e => setEditForm({ ...editForm, priority: e.target.value as any })}>{PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}</select></div>
      </Modal>}
    </div>
  );
}
function Modal({ title, onClose, onSubmit, children }: { title: string; onClose: () => void; onSubmit: () => void; children: React.ReactNode }) {
  return (<div className="modal-overlay" onClick={onClose}><div className="modal" onClick={e => e.stopPropagation()}><div className="modal-header"><h2 className="modal-title">{title}</h2><button className="modal-close" onClick={onClose}>×</button></div><div className="modal-body">{children}</div><div className="modal-footer"><button className="btn btn-secondary" onClick={onClose}>Cancel</button><button className="btn btn-primary" onClick={onSubmit}>Save</button></div></div></div>);
}