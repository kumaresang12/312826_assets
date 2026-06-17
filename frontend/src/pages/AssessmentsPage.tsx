import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_assessments, create_assessment, update_assessment, delete_assessment, approve_assessment, list_claims, list_users } from '../api-client';
import { ASSESSMENT_STATUS_OPTIONS, ASSESSMENT_TYPE_OPTIONS, DAMAGE_SEVERITY_OPTIONS, DECISION_OPTIONS } from '../types';
import type { AssessmentResponse, AssessmentCreate, AssessmentUpdate, AssessmentListParams, AssessmentStatus, AssessmentType, DamageSeverity, Decision, ClaimResponse, UserResponse } from '../types';

export default function AssessmentsPage() {
  const [searchParams] = useSearchParams();
  const [items, setItems] = useState<AssessmentResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<AssessmentListParams>({ status: searchParams.get('status') as AssessmentStatus || undefined });
  const [showModal, setShowModal] = useState(false);
  const [showApproveModal, setShowApproveModal] = useState(false);
  const [editing, setEditing] = useState<AssessmentResponse | null>(null);
  const [selectedItem, setSelectedItem] = useState<AssessmentResponse | null>(null);
  const [form, setForm] = useState<AssessmentCreate>({ claim_id: '', assessment_type: 'initial', damage_description: '' });
  const [approveForm, setApproveForm] = useState<{ decision: Decision; approved_amount: string; notes: string }>({ decision: 'approved', approved_amount: '', notes: '' });
  const [claims, setClaims] = useState<ClaimResponse[]>([]);
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [toast, setToast] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const load = async (params: AssessmentListParams) => {
    setLoading(true);
    try {
      const res = await list_assessments(params);
      setItems(res.items);
      setTotal(res.total);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadClaims = async () => {
    try { const res = await list_claims({ page_size: 100 }); setClaims(res.items); } catch (e) { /* ignore */ }
  };

  const loadUsers = async () => {
    try { const res = await list_users({ page_size: 100 }); setUsers(res.items); } catch (e) { /* ignore */ }
  };

  useEffect(() => { load(filters); }, [filters]);
  useEffect(() => { loadClaims(); loadUsers(); }, []);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const formatDate = (d: string) => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const formatCurrency = (amount: number | null) => amount != null ? `$${amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}` : '-';

  const getStatusPill = (status: AssessmentStatus) => {
    const map: Record<AssessmentStatus, string> = { pending: 'pill-yellow', in_progress: 'pill-blue', completed: 'pill-purple', approved: 'pill-green', rejected: 'pill-red' };
    return <span className={`pill ${map[status]}`}>{status.replace(/_/g, ' ')}</span>;
  };

  const columns: Column<AssessmentResponse>[] = [
    { key: 'claim_number', header: 'Claim #' },
    { key: 'assessment_type', header: 'Type' },
    { key: 'damage_severity', header: 'Severity', render: (v) => v || '-' },
    { key: 'recommended_amount', header: 'Recommended', render: (v) => formatCurrency(v as number | null) },
    { key: 'status', header: 'Status', render: (v) => getStatusPill(v as AssessmentStatus) },
    { key: 'assessor_name', header: 'Assessor', render: (v) => v || '-' },
    { key: 'assessment_date', header: 'Date', render: (v) => formatDate(String(v)) },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        {(row.status === 'completed' || row.status === 'in_progress') && <button className="btn btn-sm btn-primary" onClick={(e) => { e.stopPropagation(); openApproveModal(row); }}>Approve/Reject</button>}
        <button className="btn btn-sm btn-secondary" onClick={(e) => { e.stopPropagation(); openEdit(row); }}>Edit</button>
        <button className="btn btn-sm btn-danger" onClick={(e) => { e.stopPropagation(); handleDelete(row.id); }}>Delete</button>
      </div>
    )},
  ];

  const openCreate = () => {
    setEditing(null);
    setForm({ claim_id: '', assessment_type: 'initial', damage_description: '' });
    setShowModal(true);
  };

  const openEdit = (item: AssessmentResponse) => {
    setEditing(item);
    setForm({ claim_id: item.claim_id, assessment_type: item.assessment_type, damage_description: item.damage_description, damage_severity: item.damage_severity || undefined, recommended_amount: item.recommended_amount || undefined, reserve_amount: item.reserve_amount || undefined, notes: item.notes || '' });
    setShowModal(true);
  };

  const openApproveModal = (item: AssessmentResponse) => {
    setSelectedItem(item);
    setApproveForm({ decision: 'approved', approved_amount: item.recommended_amount?.toString() || '', notes: '' });
    setShowApproveModal(true);
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      if (editing) {
        const upd: AssessmentUpdate = { damage_description: form.damage_description, damage_severity: form.damage_severity, recommended_amount: form.recommended_amount, reserve_amount: form.reserve_amount, notes: form.notes };
        await update_assessment(editing.id, upd);
        setToast('Assessment updated');
      } else {
        await create_assessment(form);
        setToast('Assessment created');
      }
      setShowModal(false);
      load(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleApprove = async () => {
    if (!selectedItem) return;
    setSubmitting(true);
    try {
      await approve_assessment(selectedItem.id, approveForm.decision, approveForm.approved_amount ? Number(approveForm.approved_amount) : undefined, approveForm.notes || undefined);
      setToast(`Assessment ${approveForm.decision}`);
      setShowApproveModal(false);
      load(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this assessment?')) return;
    try {
      await delete_assessment(id);
      setToast('Assessment deleted');
      load(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Assessments ({total})</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ New Assessment</button>
      </div>
      <div className="card">
        <div className="filters">
          <select className="filter-select" value={filters.status || ''} onChange={(e) => setFilters({ ...filters, status: e.target.value as AssessmentStatus || undefined })}>
            <option value="">All Statuses</option>
            {ASSESSMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
          </select>
          <input className="filter-input" placeholder="Claim ID..." value={filters.claim_id || ''} onChange={(e) => setFilters({ ...filters, claim_id: e.target.value || undefined })} />
        </div>
        {loading ? <div className="loading">Loading...</div> : <DataTable data={items} columns={columns} />}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">{editing ? 'Edit Assessment' : 'New Assessment'}</span><button className="modal-close" onClick={() => setShowModal(false)}>&times;</button></div>
            <div className="modal-body">
              {!editing && (
                <div className="form-group"><label className="form-label required">Claim</label><select className="form-select" value={form.claim_id} onChange={(e) => setForm({ ...form, claim_id: e.target.value })}><option value="">Select...</option>{claims.map(c => <option key={c.id} value={c.id}>{c.claim_number} - {c.policyholder_name}</option>)}</select></div>
              )}
              <div className="form-group"><label className="form-label">Assessor</label><select className="form-select" value={form.assessor_id || ''} onChange={(e) => setForm({ ...form, assessor_id: e.target.value || undefined })}><option value="">Select...</option>{users.map(u => <option key={u.id} value={u.id}>{u.full_name}</option>)}</select></div>
              <div className="form-group"><label className="form-label required">Assessment Type</label><select className="form-select" value={form.assessment_type} onChange={(e) => setForm({ ...form, assessment_type: e.target.value as AssessmentType })}>{ASSESSMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}</select></div>
              <div className="form-group"><label className="form-label required">Damage Description</label><textarea className="form-textarea" value={form.damage_description} onChange={(e) => setForm({ ...form, damage_description: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Damage Severity</label><select className="form-select" value={form.damage_severity || ''} onChange={(e) => setForm({ ...form, damage_severity: e.target.value as DamageSeverity || undefined })}><option value="">Select...</option>{DAMAGE_SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Recommended Amount</label><input className="form-input" type="number" step="0.01" value={form.recommended_amount || ''} onChange={(e) => setForm({ ...form, recommended_amount: e.target.value ? Number(e.target.value) : undefined })} /></div>
              <div className="form-group"><label className="form-label">Reserve Amount</label><input className="form-input" type="number" step="0.01" value={form.reserve_amount || ''} onChange={(e) => setForm({ ...form, reserve_amount: e.target.value ? Number(e.target.value) : undefined })} /></div>
              <div className="form-group"><label className="form-label">Notes</label><textarea className="form-textarea" value={form.notes || ''} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleSubmit} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {showApproveModal && (
        <div className="modal-overlay" onClick={() => setShowApproveModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">Approve/Reject Assessment</span><button className="modal-close" onClick={() => setShowApproveModal(false)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Decision</label><select className="form-select" value={approveForm.decision} onChange={(e) => setApproveForm({ ...approveForm, decision: e.target.value as Decision })}>{DECISION_OPTIONS.map(d => <option key={d} value={d}>{d}</option>)}</select></div>
              {approveForm.decision === 'approved' && <div className="form-group"><label className="form-label">Approved Amount</label><input className="form-input" type="number" step="0.01" value={approveForm.approved_amount} onChange={(e) => setApproveForm({ ...approveForm, approved_amount: e.target.value })} /></div>}
              <div className="form-group"><label className="form-label">Notes</label><textarea className="form-textarea" value={approveForm.notes} onChange={(e) => setApproveForm({ ...approveForm, notes: e.target.value })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowApproveModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleApprove} disabled={submitting}>{submitting ? 'Submitting...' : 'Submit'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}