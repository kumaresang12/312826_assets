import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_claims, create_claim, update_claim, delete_claim, submit_claim, assign_claim, list_policyholders, list_users } from '../api-client';
import type { ClaimResponse, ClaimCreate, ClaimUpdate, ClaimListParams, PolicyholderResponse, UserResponse } from '../types';
import { CLAIM_STATUS_OPTIONS, LOSS_TYPE_OPTIONS } from '../types';
const statusColors: Record<string, string> = {
  draft: 'pill-gray', submitted: 'pill-blue', assigned: 'pill-indigo', in_review: 'pill-yellow',
  approved: 'pill-green', denied: 'pill-red', settled: 'pill-teal', closed: 'pill-gray'
};
const lossTypeColors: Record<string, string> = {
  auto: 'pill-blue', property: 'pill-orange', liability: 'pill-purple', health: 'pill-pink', other: 'pill-gray'
};
export default function ClaimsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [claims, setClaims] = useState<ClaimResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ClaimListParams>({
    status: (searchParams.get('status') as ClaimListParams['status']) || undefined,
    page: 1, page_size: 20
  });
  const [totalPages, setTotalPages] = useState(1);
  const [policyholders, setPolicyholders] = useState<PolicyholderResponse[]>([]);
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [showCreate, setShowCreate] = useState(false);
  const [showEdit, setShowEdit] = useState<ClaimResponse | null>(null);
  const [showAssign, setShowAssign] = useState<ClaimResponse | null>(null);
  const [form, setForm] = useState<ClaimCreate>({ policyholder_id: '', loss_date: '', loss_type: 'auto', loss_description: '' });
  const [editForm, setEditForm] = useState<ClaimUpdate>({});
  const [assignUserId, setAssignUserId] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (params: ClaimListParams) => {
    setLoading(true);
    try {
      const [claimsRes, phRes, usersRes] = await Promise.all([
        list_claims(params),
        list_policyholders({ page_size: 100 }),
        list_users({ page_size: 100 })
      ]);
      setClaims(claimsRes.items);
      setTotal(claimsRes.total);
      setTotalPages(claimsRes.total_pages);
      setPolicyholders(phRes.items);
      setUsers(usersRes.items);
      setError(null);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleSearch = (val: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => setFilters(f => ({ ...f, search: val || undefined, page: 1 })), 300));
  };
  const handleCreate = async () => {
    setSubmitting(true);
    try {
      await create_claim(form);
      setShowCreate(false);
      setForm({ policyholder_id: '', loss_date: '', loss_type: 'auto', loss_description: '' });
      setToast('Claim created');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };
  const handleUpdate = async () => {
    if (!showEdit) return;
    setSubmitting(true);
    try {
      await update_claim(showEdit.id, editForm);
      setShowEdit(null);
      setToast('Claim updated');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this claim?')) return;
    try {
      await delete_claim(id);
      setToast('Claim deleted');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const handleSubmit = async (id: string) => {
    try {
      await submit_claim(id);
      setToast('Claim submitted');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const handleAssign = async () => {
    if (!showAssign || !assignUserId) return;
    setSubmitting(true);
    try {
      await assign_claim(showAssign.id, assignUserId);
      setShowAssign(null);
      setAssignUserId('');
      setToast('Claim assigned');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };
  const formatDate = (d: string) => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const formatCurrency = (v: number | null) => v != null ? `$${v.toLocaleString('en-US', { minimumFractionDigits: 2 })}` : '-';
  const columns: Column<ClaimResponse>[] = [
    { key: 'claim_number', header: 'Claim #' },
    { key: 'policyholder_name', header: 'Policyholder' },
    { key: 'loss_type', header: 'Type', render: v => <span className={`pill ${lossTypeColors[v as string]}`}>{v as string}</span> },
    { key: 'loss_date', header: 'Loss Date', render: v => formatDate(v as string) },
    { key: 'estimated_amount', header: 'Est. Amount', render: v => formatCurrency(v as number | null) },
    { key: 'status', header: 'Status', render: v => <span className={`pill ${statusColors[v as string]}`}>{(v as string).replace('_', ' ')}</span> },
    { key: 'assigned_to_name', header: 'Assigned To', render: v => (v as string) || '-' },
    { key: 'created_at', header: 'Created', render: v => formatDate(v as string) }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Claims ({total})</h1>
        <button className="btn btn-primary" onClick={() => setShowCreate(true)}>+ New Claim</button>
      </div>
      <div className="card">
        <div className="filters">
          <input className="filter-input" placeholder="Search claims..." onChange={e => handleSearch(e.target.value)} />
          <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as ClaimListParams['status'] || undefined, page: 1 }))}>
            <option value="">All Statuses</option>
            {CLAIM_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
          <select className="filter-select" value={filters.policyholder_id || ''} onChange={e => setFilters(f => ({ ...f, policyholder_id: e.target.value || undefined, page: 1 }))}>
            <option value="">All Policyholders</option>
            {policyholders.map(p => <option key={p.id} value={p.id}>{p.first_name} {p.last_name}</option>)}
          </select>
          <select className="filter-select" value={filters.assigned_to_id || ''} onChange={e => setFilters(f => ({ ...f, assigned_to_id: e.target.value || undefined, page: 1 }))}>
            <option value="">All Assignees</option>
            {users.map(u => <option key={u.id} value={u.id}>{u.first_name} {u.last_name}</option>)}
          </select>
        </div>
        {loading ? <div className="loading">Loading...</div> : error ? <div className="error">{error}</div> : (
          <>
            <DataTable data={claims} columns={columns} actions={row => (
              <>
                <button className="btn btn-sm btn-secondary" onClick={() => navigate(`/claims/${row.id}`)}>View</button>
                <button className="icon-btn" onClick={() => { setShowEdit(row); setEditForm({ loss_description: row.loss_description, loss_location: row.loss_location || '', estimated_amount: row.estimated_amount || undefined }); }}>✏️</button>
                {row.status === 'draft' && <button className="btn btn-sm btn-success" onClick={() => handleSubmit(row.id)}>Submit</button>}
                {row.status === 'submitted' && <button className="btn btn-sm btn-primary" onClick={() => setShowAssign(row)}>Assign</button>}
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
            <div className="modal-header"><h2 className="modal-title">New Claim</h2><button className="modal-close" onClick={() => setShowCreate(false)}>×</button></div>
            <div className="form-group"><label className="form-label required">Policyholder</label>
              <select className="form-select" value={form.policyholder_id} onChange={e => setForm(f => ({ ...f, policyholder_id: e.target.value }))}>
                <option value="">Select...</option>
                {policyholders.map(p => <option key={p.id} value={p.id}>{p.first_name} {p.last_name} ({p.policy_number})</option>)}
              </select>
            </div>
            <div className="form-group"><label className="form-label required">Loss Date</label>
              <input type="date" className="form-input" value={form.loss_date} onChange={e => setForm(f => ({ ...f, loss_date: e.target.value }))} />
            </div>
            <div className="form-group"><label className="form-label required">Loss Type</label>
              <select className="form-select" value={form.loss_type} onChange={e => setForm(f => ({ ...f, loss_type: e.target.value as typeof form.loss_type }))}>
                {LOSS_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div className="form-group"><label className="form-label required">Description</label>
              <textarea className="form-textarea" value={form.loss_description} onChange={e => setForm(f => ({ ...f, loss_description: e.target.value }))} />
            </div>
            <div className="form-group"><label className="form-label">Loss Location</label>
              <input className="form-input" value={form.loss_location || ''} onChange={e => setForm(f => ({ ...f, loss_location: e.target.value }))} />
            </div>
            <div className="form-group"><label className="form-label">Estimated Amount</label>
              <input type="number" step="0.01" className="form-input" value={form.estimated_amount || ''} onChange={e => setForm(f => ({ ...f, estimated_amount: e.target.value ? Number(e.target.value) : undefined }))} />
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button>
              <button className="btn btn-primary" disabled={submitting || !form.policyholder_id || !form.loss_date || !form.loss_description} onClick={handleCreate}>{submitting ? 'Creating...' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {showEdit && (
        <div className="modal-overlay" onClick={() => setShowEdit(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Edit Claim</h2><button className="modal-close" onClick={() => setShowEdit(null)}>×</button></div>
            <div className="form-group"><label className="form-label">Description</label>
              <textarea className="form-textarea" value={editForm.loss_description || ''} onChange={e => setEditForm(f => ({ ...f, loss_description: e.target.value }))} />
            </div>
            <div className="form-group"><label className="form-label">Loss Location</label>
              <input className="form-input" value={editForm.loss_location || ''} onChange={e => setEditForm(f => ({ ...f, loss_location: e.target.value }))} />
            </div>
            <div className="form-group"><label className="form-label">Estimated Amount</label>
              <input type="number" step="0.01" className="form-input" value={editForm.estimated_amount || ''} onChange={e => setEditForm(f => ({ ...f, estimated_amount: e.target.value ? Number(e.target.value) : undefined }))} />
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setShowEdit(null)}>Cancel</button>
              <button className="btn btn-primary" disabled={submitting} onClick={handleUpdate}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {showAssign && (
        <div className="modal-overlay" onClick={() => setShowAssign(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Assign Claim</h2><button className="modal-close" onClick={() => setShowAssign(null)}>×</button></div>
            <div className="form-group"><label className="form-label required">Assign To</label>
              <select className="form-select" value={assignUserId} onChange={e => setAssignUserId(e.target.value)}>
                <option value="">Select user...</option>
                {users.filter(u => u.is_active).map(u => <option key={u.id} value={u.id}>{u.first_name} {u.last_name} ({u.role})</option>)}
              </select>
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setShowAssign(null)}>Cancel</button>
              <button className="btn btn-primary" disabled={submitting || !assignUserId} onClick={handleAssign}>{submitting ? 'Assigning...' : 'Assign'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}