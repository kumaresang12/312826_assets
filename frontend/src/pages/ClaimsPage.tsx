import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_claims, create_claim, update_claim, delete_claim, list_policyholders } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { ClaimResponse, ClaimCreate, ClaimUpdate, ClaimListParams, ClaimStatus, WorkflowStage, ClaimType, PolicyholderResponse } from '../types';
import { CLAIM_STATUS_OPTIONS, WORKFLOW_STAGE_OPTIONS, CLAIM_TYPE_OPTIONS } from '../types';

function formatDate(d: string): string {
  if (!d) return '';
  return new Date(d).toLocaleDateString('en-US');
}

function formatCurrency(val: number): string {
  return '$' + val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function getStatusPill(status: ClaimStatus): string {
  const map: Record<ClaimStatus, string> = {
    submitted: 'pill-blue', under_review: 'pill-yellow', pending_approval: 'pill-orange',
    approved: 'pill-green', denied: 'pill-red', paid: 'pill-purple'
  };
  return map[status] || 'pill-gray';
}

function getStagePill(stage: WorkflowStage): string {
  const map: Record<WorkflowStage, string> = {
    intake: 'pill-blue', validation: 'pill-yellow', triage: 'pill-orange',
    approval: 'pill-purple', payment: 'pill-green', closed: 'pill-gray'
  };
  return map[stage] || 'pill-gray';
}

export default function ClaimsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [items, setItems] = useState<ClaimResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<ClaimListParams>(() => ({
    page: 1, page_size: 20,
    status: (searchParams.get('status') as ClaimStatus) || undefined,
    policyholder_id: searchParams.get('policyholder_id') || undefined
  }));
  const [showCreate, setShowCreate] = useState(false);
  const [showEdit, setShowEdit] = useState<ClaimResponse | null>(null);
  const [formData, setFormData] = useState<ClaimCreate>({ policyholder_id: '', service_date: '', claim_type: 'medical', diagnosis_code: '', procedure_code: '', billed_amount: 0, provider_name: '', provider_npi: '' });
  const [editData, setEditData] = useState<ClaimUpdate>({});
  const [policyholders, setPolicyholders] = useState<PolicyholderResponse[]>([]);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const load = async (p: ClaimListParams) => {
    setLoading(true);
    setError(null);
    try {
      const res = await list_claims(p);
      setItems(res.items);
      setTotal(res.total);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadPolicyholders = async () => {
    try {
      const res = await list_policyholders({ page_size: 100, status: 'active' });
      setPolicyholders(res.items);
    } catch (e) { /* ignore */ }
  };

  useEffect(() => { load(filters); }, [filters]);
  useEffect(() => { loadPolicyholders(); }, []);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const handleSearch = (val: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => setFilters(f => ({ ...f, search: val || undefined, page: 1 })), 300));
  };

  const handleCreate = async () => {
    setSaving(true);
    try {
      await create_claim(formData);
      setShowCreate(false);
      setFormData({ policyholder_id: '', service_date: '', claim_type: 'medical', diagnosis_code: '', procedure_code: '', billed_amount: 0, provider_name: '', provider_npi: '' });
      setToast({ msg: 'Claim submitted', type: 'success' });
      load(filters);
    } catch (e) {
      setToast({ msg: (e as Error).message, type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleUpdate = async () => {
    if (!showEdit) return;
    setSaving(true);
    try {
      await update_claim(showEdit.id, editData);
      setShowEdit(null);
      setToast({ msg: 'Claim updated', type: 'success' });
      load(filters);
    } catch (e) {
      setToast({ msg: (e as Error).message, type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string, status: ClaimStatus) => {
    if (status !== 'submitted') {
      setToast({ msg: 'Only submitted claims can be deleted', type: 'error' });
      return;
    }
    if (!window.confirm('Are you sure you want to delete this claim?')) return;
    try {
      await delete_claim(id);
      setToast({ msg: 'Claim deleted', type: 'success' });
      load(filters);
    } catch (e) {
      setToast({ msg: (e as Error).message, type: 'error' });
    }
  };

  const openEdit = (row: ClaimResponse) => {
    setShowEdit(row);
    setEditData({
      diagnosis_code: row.diagnosis_code, diagnosis_description: row.diagnosis_description,
      procedure_code: row.procedure_code, procedure_description: row.procedure_description,
      billed_amount: row.billed_amount, notes: row.notes || ''
    });
  };

  const columns: Column<ClaimResponse>[] = [
    { key: 'claim_number', header: 'Claim #' },
    { key: 'policyholder_name', header: 'Policyholder' },
    { key: 'service_date', header: 'Service Date', render: (v) => formatDate(v as string) },
    { key: 'claim_type', header: 'Type' },
    { key: 'billed_amount', header: 'Amount', render: (v) => formatCurrency(v as number) },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill ${getStatusPill(v as ClaimStatus)}`}>{(v as string).replace('_', ' ')}</span> },
    { key: 'workflow_stage', header: 'Stage', render: (v) => <span className={`pill ${getStagePill(v as WorkflowStage)}`}>{v as string}</span> },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell" onClick={e => e.stopPropagation()}>
        <button className="btn btn-sm btn-secondary" onClick={() => openEdit(row)}>Edit</button>
        <button className="icon-btn danger" onClick={() => handleDelete(row.id, row.status)}>
          <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
        </button>
      </div>
    )}
  ];

  const pageCount = Math.ceil(total / (filters.page_size || 20));

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Claims</h1>
        <button className="btn btn-primary" onClick={() => setShowCreate(true)}>+ Submit Claim</button>
      </div>
      <div className="card">
        <div className="filters">
          <input className="filter-input" placeholder="Search claims..." onChange={e => handleSearch(e.target.value)} />
          <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as ClaimStatus || undefined, page: 1 }))}>
            <option value="">All Statuses</option>
            {CLAIM_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
          <select className="filter-select" value={filters.workflow_stage || ''} onChange={e => setFilters(f => ({ ...f, workflow_stage: e.target.value as WorkflowStage || undefined, page: 1 }))}>
            <option value="">All Stages</option>
            {WORKFLOW_STAGE_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          <input type="date" className="filter-input" value={filters.date_from || ''} onChange={e => setFilters(f => ({ ...f, date_from: e.target.value || undefined, page: 1 }))} />
          <input type="date" className="filter-input" value={filters.date_to || ''} onChange={e => setFilters(f => ({ ...f, date_to: e.target.value || undefined, page: 1 }))} />
        </div>
        {error && <div className="error">{error}</div>}
        {loading ? <div className="loading">Loading...</div> : (
          <>
            <DataTable data={items} columns={columns} keyField="id" onRowClick={row => navigate(`/claims/${row.id}`)} />
            <div className="pagination">
              <span className="pagination-info">Showing {items.length} of {total} results</span>
              <div className="pagination-buttons">
                <button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Prev</button>
                <span style={{ padding: '0 0.5rem' }}>Page {filters.page} of {pageCount || 1}</span>
                <button className="btn btn-secondary btn-sm" disabled={filters.page === pageCount || pageCount === 0} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>

      {showCreate && (
        <div className="modal-overlay" onClick={() => setShowCreate(false)}>
          <div className="modal modal-lg" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Submit Claim</h2>
              <button className="modal-close" onClick={() => setShowCreate(false)}>&times;</button>
            </div>
            <div className="form-group">
              <label className="form-label required">Policyholder</label>
              <select className="form-select" value={formData.policyholder_id} onChange={e => setFormData(f => ({ ...f, policyholder_id: e.target.value }))}>
                <option value="">Select policyholder...</option>
                {policyholders.map(p => <option key={p.id} value={p.id}>{p.first_name} {p.last_name} ({p.member_id})</option>)}
              </select>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label required">Service Date</label>
                <input type="date" className="form-input" value={formData.service_date} onChange={e => setFormData(f => ({ ...f, service_date: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Claim Type</label>
                <select className="form-select" value={formData.claim_type} onChange={e => setFormData(f => ({ ...f, claim_type: e.target.value as ClaimType }))}>
                  {CLAIM_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
                </select>
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label required">Diagnosis Code</label>
                <input className="form-input" value={formData.diagnosis_code} onChange={e => setFormData(f => ({ ...f, diagnosis_code: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Diagnosis Description</label>
                <input className="form-input" value={formData.diagnosis_description || ''} onChange={e => setFormData(f => ({ ...f, diagnosis_description: e.target.value }))} />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label required">Procedure Code</label>
                <input className="form-input" value={formData.procedure_code} onChange={e => setFormData(f => ({ ...f, procedure_code: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Procedure Description</label>
                <input className="form-input" value={formData.procedure_description || ''} onChange={e => setFormData(f => ({ ...f, procedure_description: e.target.value }))} />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label required">Billed Amount</label>
              <input type="number" step="0.01" className="form-input" value={formData.billed_amount || ''} onChange={e => setFormData(f => ({ ...f, billed_amount: Number(e.target.value) }))} />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label required">Provider Name</label>
                <input className="form-input" value={formData.provider_name} onChange={e => setFormData(f => ({ ...f, provider_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Provider NPI</label>
                <input className="form-input" value={formData.provider_npi} onChange={e => setFormData(f => ({ ...f, provider_npi: e.target.value }))} />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Facility Name</label>
              <input className="form-input" value={formData.facility_name || ''} onChange={e => setFormData(f => ({ ...f, facility_name: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Notes</label>
              <textarea className="form-textarea" value={formData.notes || ''} onChange={e => setFormData(f => ({ ...f, notes: e.target.value }))} />
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={saving}>{saving ? 'Submitting...' : 'Submit'}</button>
            </div>
          </div>
        </div>
      )}

      {showEdit && (
        <div className="modal-overlay" onClick={() => setShowEdit(null)}>
          <div className="modal modal-lg" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Claim</h2>
              <button className="modal-close" onClick={() => setShowEdit(null)}>&times;</button>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Diagnosis Code</label>
                <input className="form-input" value={editData.diagnosis_code || ''} onChange={e => setEditData(f => ({ ...f, diagnosis_code: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Diagnosis Description</label>
                <input className="form-input" value={editData.diagnosis_description || ''} onChange={e => setEditData(f => ({ ...f, diagnosis_description: e.target.value }))} />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Procedure Code</label>
                <input className="form-input" value={editData.procedure_code || ''} onChange={e => setEditData(f => ({ ...f, procedure_code: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Procedure Description</label>
                <input className="form-input" value={editData.procedure_description || ''} onChange={e => setEditData(f => ({ ...f, procedure_description: e.target.value }))} />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Billed Amount</label>
              <input type="number" step="0.01" className="form-input" value={editData.billed_amount || ''} onChange={e => setEditData(f => ({ ...f, billed_amount: Number(e.target.value) }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Notes</label>
              <textarea className="form-textarea" value={editData.notes || ''} onChange={e => setEditData(f => ({ ...f, notes: e.target.value }))} />
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setShowEdit(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate} disabled={saving}>{saving ? 'Saving...' : 'Update'}</button>
            </div>
          </div>
        </div>
      )}

      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}