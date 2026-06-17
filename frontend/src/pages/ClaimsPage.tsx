import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_claims, create_claim, update_claim, delete_claim, list_policies } from '../api-client';
import type { ClaimResponse, ClaimListParams, ClaimCreateRequest, ClaimUpdateRequest, PolicyResponse } from '../types';
import { CLAIM_STATUS_OPTIONS, CLAIM_TYPE_OPTIONS, CLAIM_PRIORITY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
const formatCurrency = (n: number) => `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const formatDate = (d: string) => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
const statusPill = (s: string) => {
  const map: Record<string, string> = { submitted: 'pill-blue', under_review: 'pill-yellow', approved: 'pill-green', denied: 'pill-red', paid: 'pill-purple' };
  return <span className={`pill ${map[s] || 'pill-gray'}`}>{s.replace('_', ' ')}</span>;
};
const priorityPill = (p: string) => {
  const map: Record<string, string> = { low: 'pill-gray', medium: 'pill-blue', high: 'pill-orange', urgent: 'pill-red' };
  return <span className={`pill ${map[p] || 'pill-gray'}`}>{p}</span>;
};
const typePill = (t: string) => {
  const map: Record<string, string> = { health: 'pill-teal', property: 'pill-indigo', auto: 'pill-amber', life: 'pill-pink' };
  return <span className={`pill ${map[t] || 'pill-gray'}`}>{t}</span>;
};
export default function ClaimsPage() {
  const navigate = useNavigate();
  const [claims, setClaims] = useState<ClaimResponse[]>([]);
  const [policies, setPolicies] = useState<PolicyResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<ClaimListParams>({ page: 1, page_size: 20 });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingClaim, setEditingClaim] = useState<ClaimResponse | null>(null);
  const [createForm, setCreateForm] = useState<ClaimCreateRequest>({ policy_id: '', claim_type: 'health', description: '', claim_amount: 0, incident_date: '' });
  const [editForm, setEditForm] = useState<ClaimUpdateRequest>({});
  const [submitting, setSubmitting] = useState(false);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (p: ClaimListParams) => {
    setLoading(true);
    try {
      const res = await list_claims(p);
      setClaims(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  const loadPolicies = async () => {
    try {
      const res = await list_policies({ status: 'active', page_size: 100 });
      setPolicies(res.items);
    } catch (e) {
      console.error(e);
    }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { loadPolicies(); }, []);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => setFilters(f => ({ ...f, search: value || undefined, page: 1 })), 300));
  };
  const handleCreate = async () => {
    setSubmitting(true);
    try {
      await create_claim(createForm);
      showToast('Claim created successfully', 'success');
      setShowCreateModal(false);
      setCreateForm({ policy_id: '', claim_type: 'health', description: '', claim_amount: 0, incident_date: '' });
      loadData(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const handleEdit = async () => {
    if (!editingClaim) return;
    setSubmitting(true);
    try {
      await update_claim(editingClaim.id, editForm);
      showToast('Claim updated successfully', 'success');
      setShowEditModal(false);
      setEditingClaim(null);
      loadData(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (claim: ClaimResponse) => {
    if (!window.confirm(`Delete claim ${claim.claim_number}?`)) return;
    try {
      await delete_claim(claim.id);
      showToast('Claim deleted successfully', 'success');
      loadData(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const openEdit = (claim: ClaimResponse) => {
    setEditingClaim(claim);
    setEditForm({ description: claim.description, claim_amount: claim.claim_amount, incident_location: claim.incident_location, notes: claim.notes, priority: claim.priority });
    setShowEditModal(true);
  };
  const columns: Column<ClaimResponse>[] = [
    { key: 'claim_number', header: 'Claim #' },
    { key: 'policyholder_name', header: 'Policyholder' },
    { key: 'claim_type', header: 'Type', render: v => typePill(String(v)) },
    { key: 'claim_amount', header: 'Amount', render: v => formatCurrency(Number(v)) },
    { key: 'status', header: 'Status', render: v => statusPill(String(v)) },
    { key: 'priority', header: 'Priority', render: v => priorityPill(String(v)) },
    { key: 'due_date', header: 'Due Date', render: (v, row) => (<span>{formatDate(String(v))} {row.is_overdue && <span className="overdue-badge">⚠ Overdue</span>}</span>) },
    { key: 'created_at', header: 'Created', render: v => formatDate(String(v)) },
    { key: 'id' as keyof ClaimResponse, header: 'Actions', render: (_, row) => (
      <div className="actions-cell">
        <button className="action-btn" onClick={e => { e.stopPropagation(); openEdit(row); }} title="Edit">✏️</button>
        <button className="action-btn danger" onClick={e => { e.stopPropagation(); handleDelete(row); }} title="Delete">🗑️</button>
      </div>
    )},
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Claims</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ New Claim</button>
      </div>
      <div className="filters-bar">
        <input type="text" className="search-input" placeholder="Search claims..." onChange={e => handleSearch(e.target.value)} />
        <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as ClaimListParams['status'] || undefined, page: 1 }))}>
          <option value="">All Status</option>
          {CLAIM_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-select" value={filters.claim_type || ''} onChange={e => setFilters(f => ({ ...f, claim_type: e.target.value as ClaimListParams['claim_type'] || undefined, page: 1 }))}>
          <option value="">All Types</option>
          {CLAIM_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
        <select className="filter-select" value={filters.priority || ''} onChange={e => setFilters(f => ({ ...f, priority: e.target.value as ClaimListParams['priority'] || undefined, page: 1 }))}>
          <option value="">All Priorities</option>
          {CLAIM_PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
        </select>
      </div>
      <div className="card">
        <DataTable<ClaimResponse> data={claims} columns={columns} loading={loading} onRowClick={c => navigate(`/claims/${c.id}`)} emptyMessage="No claims found" />
        {totalPages > 1 && (
          <div className="pagination">
            <div className="pagination-info">Showing {claims.length} of {total} claims</div>
            <div className="pagination-controls">
              <button className="pagination-btn" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Prev</button>
              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                const page = i + 1;
                return <button key={page} className={`pagination-btn ${filters.page === page ? 'active' : ''}`} onClick={() => setFilters(f => ({ ...f, page }))}>{page}</button>;
              })}
              <button className="pagination-btn" disabled={filters.page === totalPages} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
            </div>
          </div>
        )}
      </div>
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">New Claim</h2><button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Policy <span className="required">*</span></label>
                <select className="form-select" value={createForm.policy_id} onChange={e => setCreateForm(f => ({ ...f, policy_id: e.target.value }))}>
                  <option value="">Select policy</option>
                  {policies.map(p => <option key={p.id} value={p.id}>{p.policy_number} - {p.holder_name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Claim Type <span className="required">*</span></label>
                <select className="form-select" value={createForm.claim_type} onChange={e => setCreateForm(f => ({ ...f, claim_type: e.target.value as ClaimCreateRequest['claim_type'] }))}>
                  {CLAIM_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Description <span className="required">*</span></label>
                <textarea className="form-textarea" value={createForm.description} onChange={e => setCreateForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Claim Amount <span className="required">*</span></label>
                <input type="number" className="form-input" value={createForm.claim_amount} onChange={e => setCreateForm(f => ({ ...f, claim_amount: Number(e.target.value) }))} min="0.01" step="0.01" />
              </div>
              <div className="form-group">
                <label className="form-label">Incident Date <span className="required">*</span></label>
                <input type="date" className="form-input" value={createForm.incident_date} onChange={e => setCreateForm(f => ({ ...f, incident_date: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Incident Location</label>
                <input type="text" className="form-input" value={createForm.incident_location || ''} onChange={e => setCreateForm(f => ({ ...f, incident_location: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={createForm.notes || ''} onChange={e => setCreateForm(f => ({ ...f, notes: e.target.value || null }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={submitting || !createForm.policy_id || !createForm.description || !createForm.incident_date}>{submitting ? 'Creating...' : 'Create Claim'}</button>
            </div>
          </div>
        </div>
      )}
      {showEditModal && editingClaim && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Edit Claim</h2><button className="modal-close" onClick={() => setShowEditModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={editForm.description || ''} onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Claim Amount</label>
                <input type="number" className="form-input" value={editForm.claim_amount || ''} onChange={e => setEditForm(f => ({ ...f, claim_amount: Number(e.target.value) }))} min="0.01" step="0.01" />
              </div>
              <div className="form-group">
                <label className="form-label">Priority</label>
                <select className="form-select" value={editForm.priority || ''} onChange={e => setEditForm(f => ({ ...f, priority: e.target.value as ClaimUpdateRequest['priority'] }))}>
                  {CLAIM_PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Incident Location</label>
                <input type="text" className="form-input" value={editForm.incident_location || ''} onChange={e => setEditForm(f => ({ ...f, incident_location: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={editForm.notes || ''} onChange={e => setEditForm(f => ({ ...f, notes: e.target.value || null }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit} disabled={submitting}>{submitting ? 'Saving...' : 'Save Changes'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}