import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { list_assessments, create_assessment, update_assessment, delete_assessment, approve_assessment, reject_assessment, list_claims } from '../api-client';
import type { AssessmentResponse, AssessmentCreate, AssessmentUpdate, AssessmentListParams, ClaimResponse, AssessmentStatus } from '../types';
import { ASSESSMENT_STATUS_OPTIONS } from '../types';

export default function AssessmentsPage() {
  const [assessments, setAssessments] = useState<AssessmentResponse[]>([]);
  const [claims, setClaims] = useState<ClaimResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<AssessmentListParams>({ page: 1, page_size: 20 });
  const [totalPages, setTotalPages] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<AssessmentResponse | null>(null);
  const [form, setForm] = useState<AssessmentCreate>({ claim_id: '', damage_description: '', estimated_repair_cost: 0, reserve_amount: 0 });
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectId, setRejectId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadData = async (params: AssessmentListParams) => {
    setLoading(true);
    try {
      const [data, claimsData] = await Promise.all([list_assessments(params), list_claims({ page_size: 100 })]);
      setAssessments(data.items);
      setTotalPages(data.total_pages);
      setClaims(claimsData.items);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const formatCurrency = (amt: number) => `$${amt.toLocaleString('en-US', { minimumFractionDigits: 2 })}`;
  const formatDate = (d: string) => new Date(d).toLocaleDateString('en-US');

  const columns: Column<AssessmentResponse>[] = [
    { key: 'claim_number', header: 'Claim #' },
    { key: 'status', header: 'Status', render: v => <span className={`pill pill-${v}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'estimated_repair_cost', header: 'Est. Cost', render: v => formatCurrency(Number(v)) },
    { key: 'reserve_amount', header: 'Reserve', render: v => formatCurrency(Number(v)) },
    { key: 'liability_percentage', header: 'Liability %', render: v => v !== null ? `${v}%` : '-' },
    { key: 'created_at', header: 'Created', render: v => formatDate(String(v)) },
  ];

  const openCreate = () => {
    setEditItem(null);
    setForm({ claim_id: claims[0]?.id || '', damage_description: '', estimated_repair_cost: 0, reserve_amount: 0 });
    setShowModal(true);
  };

  const openEdit = (item: AssessmentResponse) => {
    setEditItem(item);
    setForm({ claim_id: item.claim_id, damage_description: item.damage_description, estimated_repair_cost: item.estimated_repair_cost, reserve_amount: item.reserve_amount, liability_percentage: item.liability_percentage || undefined, adjuster_notes: item.adjuster_notes || undefined });
    setShowModal(true);
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      if (editItem) {
        const updateData: AssessmentUpdate = { damage_description: form.damage_description, estimated_repair_cost: form.estimated_repair_cost, reserve_amount: form.reserve_amount, liability_percentage: form.liability_percentage, adjuster_notes: form.adjuster_notes };
        const updated = await update_assessment(editItem.id, updateData);
        setAssessments(prev => prev.map(a => a.id === editItem.id ? updated : a));
        setToast('Assessment updated');
      } else {
        const created = await create_assessment(form);
        setAssessments(prev => [created, ...prev]);
        setToast('Assessment created');
      }
      setShowModal(false);
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };

  const handleDelete = async (item: AssessmentResponse) => {
    if (!window.confirm('Delete this assessment?')) return;
    try {
      await delete_assessment(item.id);
      setAssessments(prev => prev.filter(a => a.id !== item.id));
      setToast('Assessment deleted');
    } catch (e) { setToast((e as Error).message); }
  };

  const handleApprove = async (item: AssessmentResponse) => {
    setSubmitting(true);
    try {
      const updated = await approve_assessment(item.id);
      setAssessments(prev => prev.map(a => a.id === item.id ? updated : a));
      setToast('Assessment approved');
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };

  const openReject = (id: string) => {
    setRejectId(id);
    setRejectReason('');
    setShowRejectModal(true);
  };

  const handleReject = async () => {
    if (!rejectId || !rejectReason.trim()) return;
    setSubmitting(true);
    try {
      const updated = await reject_assessment(rejectId, rejectReason);
      setAssessments(prev => prev.map(a => a.id === rejectId ? updated : a));
      setShowRejectModal(false);
      setToast('Assessment rejected');
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Assessments</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ New Assessment</button>
      </div>
      <div className="filters">
        <select className="filter-input" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as AssessmentStatus || undefined, page: 1 }))}>
          <option value="">All Statuses</option>
          {ASSESSMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <input className="filter-input" placeholder="Claim ID..." value={filters.claim_id || ''} onChange={e => setFilters(f => ({ ...f, claim_id: e.target.value || undefined, page: 1 }))} />
      </div>
      {error && <div className="error">{error}</div>}
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : (
          <DataTable data={assessments} columns={columns} actions={row => (
            <div className="action-btns">
              {(row.status === 'pending' || row.status === 'in_progress' || row.status === 'completed') && (
                <>
                  <button className="btn btn-sm btn-success" onClick={() => handleApprove(row)} disabled={submitting}>Approve</button>
                  <button className="btn btn-sm btn-danger" onClick={() => openReject(row.id)}>Reject</button>
                </>
              )}
              <button className="icon-btn" onClick={() => openEdit(row)} title="Edit">✏️</button>
              <button className="icon-btn danger" onClick={() => handleDelete(row)} title="Delete">🗑️</button>
            </div>
          )} />
        )}
        {totalPages > 1 && (
          <div className="pagination">
            <button className="btn btn-sm btn-secondary" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Prev</button>
            <span>Page {filters.page} of {totalPages}</span>
            <button className="btn btn-sm btn-secondary" disabled={filters.page === totalPages} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">{editItem ? 'Edit Assessment' : 'New Assessment'}</h2><button className="modal-close" onClick={() => setShowModal(false)}>&times;</button></div>
            <div className="modal-body">
              {!editItem && (
                <div className="form-group"><label className="form-label required">Claim</label><select className="form-select" value={form.claim_id} onChange={e => setForm(f => ({ ...f, claim_id: e.target.value }))}>{claims.map(c => <option key={c.id} value={c.id}>{c.claim_number}</option>)}</select></div>
              )}
              <div className="form-group"><label className="form-label required">Damage Description</label><textarea className="form-textarea" value={form.damage_description} onChange={e => setForm(f => ({ ...f, damage_description: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label required">Estimated Repair Cost ($)</label><input className="form-input" type="number" min="0" step="0.01" value={form.estimated_repair_cost} onChange={e => setForm(f => ({ ...f, estimated_repair_cost: parseFloat(e.target.value) || 0 }))} /></div>
              <div className="form-group"><label className="form-label required">Reserve Amount ($)</label><input className="form-input" type="number" min="0" step="0.01" value={form.reserve_amount} onChange={e => setForm(f => ({ ...f, reserve_amount: parseFloat(e.target.value) || 0 }))} /></div>
              <div className="form-group"><label className="form-label">Liability Percentage</label><input className="form-input" type="number" min="0" max="100" value={form.liability_percentage || ''} onChange={e => setForm(f => ({ ...f, liability_percentage: parseInt(e.target.value) || undefined }))} /></div>
              <div className="form-group"><label className="form-label">Adjuster Notes</label><textarea className="form-textarea" value={form.adjuster_notes || ''} onChange={e => setForm(f => ({ ...f, adjuster_notes: e.target.value }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleSubmit} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {showRejectModal && (
        <div className="modal-overlay" onClick={() => setShowRejectModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Reject Assessment</h2><button className="modal-close" onClick={() => setShowRejectModal(false)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Rejection Reason</label><textarea className="form-textarea" value={rejectReason} onChange={e => setRejectReason(e.target.value)} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowRejectModal(false)}>Cancel</button><button className="btn btn-danger" onClick={handleReject} disabled={submitting || !rejectReason.trim()}>{submitting ? 'Rejecting...' : 'Reject'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}