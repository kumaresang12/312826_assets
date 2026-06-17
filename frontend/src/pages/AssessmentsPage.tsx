import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_assessments, create_assessment, update_assessment, delete_assessment, approve_assessment, deny_assessment, list_claims, list_users } from '../api-client';
import type { AssessmentResponse, AssessmentCreate, AssessmentUpdate, AssessmentListParams, ClaimResponse, UserResponse } from '../types';
import { ASSESSMENT_STATUS_OPTIONS } from '../types';
const statusColors: Record<string, string> = {
  pending: 'pill-gray', in_progress: 'pill-blue', pending_approval: 'pill-yellow', approved: 'pill-green', denied: 'pill-red'
};
export default function AssessmentsPage() {
  const [searchParams] = useSearchParams();
  const [assessments, setAssessments] = useState<AssessmentResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<AssessmentListParams>({
    status: (searchParams.get('status') as AssessmentListParams['status']) || undefined,
    page: 1, page_size: 20
  });
  const [totalPages, setTotalPages] = useState(1);
  const [claims, setClaims] = useState<ClaimResponse[]>([]);
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [showCreate, setShowCreate] = useState(false);
  const [showEdit, setShowEdit] = useState<AssessmentResponse | null>(null);
  const [showApprove, setShowApprove] = useState<AssessmentResponse | null>(null);
  const [showDeny, setShowDeny] = useState<AssessmentResponse | null>(null);
  const [form, setForm] = useState<AssessmentCreate>({ claim_id: '', damage_description: '', reserve_amount: 0 });
  const [editForm, setEditForm] = useState<AssessmentUpdate>({});
  const [approvalNotes, setApprovalNotes] = useState('');
  const [denialReason, setDenialReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const loadData = async (params: AssessmentListParams) => {
    setLoading(true);
    try {
      const [assRes, claimsRes, usersRes] = await Promise.all([
        list_assessments(params),
        list_claims({ page_size: 100 }),
        list_users({ page_size: 100 })
      ]);
      setAssessments(assRes.items);
      setTotal(assRes.total);
      setTotalPages(assRes.total_pages);
      setClaims(claimsRes.items);
      setUsers(usersRes.items);
      setError(null);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleCreate = async () => {
    setSubmitting(true);
    try {
      await create_assessment(form);
      setShowCreate(false);
      setForm({ claim_id: '', damage_description: '', reserve_amount: 0 });
      setToast('Assessment created');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };
  const handleUpdate = async () => {
    if (!showEdit) return;
    setSubmitting(true);
    try {
      await update_assessment(showEdit.id, editForm);
      setShowEdit(null);
      setToast('Assessment updated');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this assessment?')) return;
    try {
      await delete_assessment(id);
      setToast('Assessment deleted');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const handleApprove = async () => {
    if (!showApprove) return;
    setSubmitting(true);
    try {
      await approve_assessment(showApprove.id, approvalNotes || undefined);
      setShowApprove(null);
      setApprovalNotes('');
      setToast('Assessment approved');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };
  const handleDeny = async () => {
    if (!showDeny || !denialReason) return;
    setSubmitting(true);
    try {
      await deny_assessment(showDeny.id, denialReason);
      setShowDeny(null);
      setDenialReason('');
      setToast('Assessment denied');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };
  const formatDate = (d: string) => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const formatCurrency = (v: number | null) => v != null ? `$${v.toLocaleString('en-US', { minimumFractionDigits: 2 })}` : '-';
  const columns: Column<AssessmentResponse>[] = [
    { key: 'claim_number', header: 'Claim #' },
    { key: 'damage_description', header: 'Description', render: v => (v as string).substring(0, 40) + '...' },
    { key: 'reserve_amount', header: 'Reserve', render: v => formatCurrency(v as number) },
    { key: 'recommended_amount', header: 'Recommended', render: v => formatCurrency(v as number | null) },
    { key: 'status', header: 'Status', render: v => <span className={`pill ${statusColors[v as string]}`}>{(v as string).replace('_', ' ')}</span> },
    { key: 'assessor_name', header: 'Assessor', render: v => (v as string) || '-' },
    { key: 'created_at', header: 'Created', render: v => formatDate(v as string) }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Assessments ({total})</h1>
        <button className="btn btn-primary" onClick={() => setShowCreate(true)}>+ New Assessment</button>
      </div>
      <div className="card">
        <div className="filters">
          <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as AssessmentListParams['status'] || undefined, page: 1 }))}>
            <option value="">All Statuses</option>
            {ASSESSMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
          <select className="filter-select" value={filters.assessor_id || ''} onChange={e => setFilters(f => ({ ...f, assessor_id: e.target.value || undefined, page: 1 }))}>
            <option value="">All Assessors</option>
            {users.map(u => <option key={u.id} value={u.id}>{u.first_name} {u.last_name}</option>)}
          </select>
        </div>
        {loading ? <div className="loading">Loading...</div> : error ? <div className="error">{error}</div> : (
          <>
            <DataTable data={assessments} columns={columns} actions={row => (
              <>
                <button className="icon-btn" onClick={() => { setShowEdit(row); setEditForm({ damage_description: row.damage_description, reserve_amount: row.reserve_amount, recommended_amount: row.recommended_amount || undefined, assessment_notes: row.assessment_notes || '' }); }}>✏️</button>
                {row.status === 'pending_approval' && (
                  <>
                    <button className="btn btn-sm btn-success" onClick={() => setShowApprove(row)}>Approve</button>
                    <button className="btn btn-sm btn-danger" onClick={() => setShowDeny(row)}>Deny</button>
                  </>
                )}
                <button className="icon-btn danger" onClick={() => handleDelete(row.id)}>🗑️</button>
              </>
            )} />
            <div className="pagination">
              <button className="btn btn-sm btn-secondary" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Prev</button>
              <span>Page {filters.page} of {totalPages}</span>
              <button className="btn btn-sm btn-secondary" disabled={filters.page === totalPages} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
            </div>
          </>
        )}
      </div>
      {showCreate && (
        <div className="modal-overlay" onClick={() => setShowCreate(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">New Assessment</h2><button className="modal-close" onClick={() => setShowCreate(false)}>×</button></div>
            <div className="form-group"><label className="form-label required">Claim</label>
              <select className="form-select" value={form.claim_id} onChange={e => setForm(f => ({ ...f, claim_id: e.target.value }))}>
                <option value="">Select...</option>
                {claims.map(c => <option key={c.id} value={c.id}>{c.claim_number}</option>)}
              </select>
            </div>
            <div className="form-group"><label className="form-label required">Damage Description</label>
              <textarea className="form-textarea" value={form.damage_description} onChange={e => setForm(f => ({ ...f, damage_description: e.target.value }))} />
            </div>
            <div className="form-group"><label className="form-label required">Reserve Amount</label>
              <input type="number" step="0.01" className="form-input" value={form.reserve_amount} onChange={e => setForm(f => ({ ...f, reserve_amount: Number(e.target.value) }))} />
            </div>
            <div className="form-group"><label className="form-label">Recommended Amount</label>
              <input type="number" step="0.01" className="form-input" value={form.recommended_amount || ''} onChange={e => setForm(f => ({ ...f, recommended_amount: e.target.value ? Number(e.target.value) : undefined }))} />
            </div>
            <div className="form-group"><label className="form-label">Notes</label>
              <textarea className="form-textarea" value={form.assessment_notes || ''} onChange={e => setForm(f => ({ ...f, assessment_notes: e.target.value }))} />
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button>
              <button className="btn btn-primary" disabled={submitting || !form.claim_id || !form.damage_description} onClick={handleCreate}>{submitting ? 'Creating...' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {showEdit && (
        <div className="modal-overlay" onClick={() => setShowEdit(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Edit Assessment</h2><button className="modal-close" onClick={() => setShowEdit(null)}>×</button></div>
            <div className="form-group"><label className="form-label">Damage Description</label>
              <textarea className="form-textarea" value={editForm.damage_description || ''} onChange={e => setEditForm(f => ({ ...f, damage_description: e.target.value }))} />
            </div>
            <div className="form-group"><label className="form-label">Reserve Amount</label>
              <input type="number" step="0.01" className="form-input" value={editForm.reserve_amount || ''} onChange={e => setEditForm(f => ({ ...f, reserve_amount: Number(e.target.value) }))} />
            </div>
            <div className="form-group"><label className="form-label">Recommended Amount</label>
              <input type="number" step="0.01" className="form-input" value={editForm.recommended_amount || ''} onChange={e => setEditForm(f => ({ ...f, recommended_amount: e.target.value ? Number(e.target.value) : undefined }))} />
            </div>
            <div className="form-group"><label className="form-label">Notes</label>
              <textarea className="form-textarea" value={editForm.assessment_notes || ''} onChange={e => setEditForm(f => ({ ...f, assessment_notes: e.target.value }))} />
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setShowEdit(null)}>Cancel</button>
              <button className="btn btn-primary" disabled={submitting} onClick={handleUpdate}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {showApprove && (
        <div className="modal-overlay" onClick={() => setShowApprove(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Approve Assessment</h2><button className="modal-close" onClick={() => setShowApprove(null)}>×</button></div>
            <div className="form-group"><label className="form-label">Approval Notes (optional)</label>
              <textarea className="form-textarea" value={approvalNotes} onChange={e => setApprovalNotes(e.target.value)} />
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setShowApprove(null)}>Cancel</button>
              <button className="btn btn-success" disabled={submitting} onClick={handleApprove}>{submitting ? 'Approving...' : 'Approve'}</button>
            </div>
          </div>
        </div>
      )}
      {showDeny && (
        <div className="modal-overlay" onClick={() => setShowDeny(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Deny Assessment</h2><button className="modal-close" onClick={() => setShowDeny(null)}>×</button></div>
            <div className="form-group"><label className="form-label required">Denial Reason</label>
              <textarea className="form-textarea" value={denialReason} onChange={e => setDenialReason(e.target.value)} />
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setShowDeny(null)}>Cancel</button>
              <button className="btn btn-danger" disabled={submitting || !denialReason} onClick={handleDeny}>{submitting ? 'Denying...' : 'Deny'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}