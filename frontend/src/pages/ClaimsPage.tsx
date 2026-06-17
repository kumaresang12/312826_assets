import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_claims, create_claim, update_claim, delete_claim } from '../api-client';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import type { ClaimResponse, ClaimListParams, ClaimCreateRequest, ClaimUpdateRequest, ClaimStatus, ClaimType } from '../types';
import { CLAIM_STATUS_OPTIONS, CLAIM_TYPE_OPTIONS } from '../types';
function formatCurrency(val: number): string {
  return '$' + val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
function formatDate(val: string): string {
  return new Date(val).toLocaleDateString('en-US');
}
function getStatusPillClass(status: ClaimStatus): string {
  const map: Record<ClaimStatus, string> = { submitted: 'pill-blue', under_review: 'pill-yellow', approved: 'pill-green', denied: 'pill-red', paid: 'pill-purple' };
  return map[status] || 'pill-gray';
}
function getTypePillClass(type: ClaimType): string {
  const map: Record<ClaimType, string> = { health: 'pill-teal', property: 'pill-orange', auto: 'pill-indigo', life: 'pill-pink' };
  return map[type] || 'pill-gray';
}
export default function ClaimsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [claims, setClaims] = useState<ClaimResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const initialStatus = searchParams.get('status') as ClaimStatus | null;
  const [filters, setFilters] = useState<ClaimListParams>({
    status: initialStatus || undefined,
    claim_type: undefined,
    policyholder_name: '',
    sort_by: 'created_at',
    order: 'desc',
    page: 1,
    page_size: 20,
  });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingClaim, setEditingClaim] = useState<ClaimResponse | null>(null);
  const [createForm, setCreateForm] = useState<ClaimCreateRequest>({
    policyholder_name: '',
    policyholder_email: '',
    policy_number: '',
    claim_type: 'health',
    claim_amount: 0,
    incident_date: '',
    description: '',
  });
  const [editForm, setEditForm] = useState<ClaimUpdateRequest>({});
  const [submitting, setSubmitting] = useState(false);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadClaims = async (params: ClaimListParams) => {
    setLoading(true);
    setError(null);
    try {
      const res = await list_claims(params);
      setClaims(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadClaims(filters);
  }, [filters]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleFilterChange = (key: keyof ClaimListParams, value: string) => {
    if (key === 'policyholder_name') {
      if (debounce) clearTimeout(debounce);
      setDebounce(setTimeout(() => {
        setFilters(f => ({ ...f, [key]: value || undefined, page: 1 }));
      }, 300));
    } else {
      setFilters(f => ({ ...f, [key]: value || undefined, page: 1 }));
    }
  };
  const handlePageChange = (page: number) => {
    setFilters(f => ({ ...f, page }));
  };
  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await create_claim(createForm);
      setShowCreateModal(false);
      setCreateForm({ policyholder_name: '', policyholder_email: '', policy_number: '', claim_type: 'health', claim_amount: 0, incident_date: '', description: '' });
      setToast('Claim created successfully');
      loadClaims(filters);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleEditClick = (claim: ClaimResponse) => {
    setEditingClaim(claim);
    setEditForm({
      policyholder_name: claim.policyholder_name,
      policyholder_email: claim.policyholder_email,
      claim_amount: claim.claim_amount,
      description: claim.description,
    });
    setShowEditModal(true);
  };
  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingClaim) return;
    setSubmitting(true);
    try {
      await update_claim(editingClaim.id, editForm);
      setShowEditModal(false);
      setEditingClaim(null);
      setToast('Claim updated successfully');
      loadClaims(filters);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this claim?')) return;
    try {
      await delete_claim(id);
      setToast('Claim deleted successfully');
      loadClaims(filters);
    } catch (err) {
      setToast((err as Error).message);
    }
  };
  const columns: Column<ClaimResponse>[] = [
    { key: 'claim_number', header: 'Claim #' },
    { key: 'policyholder_name', header: 'Policyholder' },
    { key: 'claim_type', header: 'Type', render: (v) => <span className={`pill ${getTypePillClass(v as ClaimType)}`}>{String(v)}</span> },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill ${getStatusPillClass(v as ClaimStatus)}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'claim_amount', header: 'Amount', render: (v) => formatCurrency(v as number) },
    { key: 'incident_date', header: 'Incident Date', render: (v) => formatDate(v as string) },
    { key: 'due_date', header: 'Due Date', render: (v, row) => (
      <span className={row.is_overdue ? 'overdue' : ''}>
        {formatDate(v as string)}
        {row.is_overdue && <span className="overdue-icon">⚠️</span>}
      </span>
    )},
    { key: 'is_overdue', header: 'Overdue', render: (v) => v ? <span className="overdue">OVERDUE</span> : '-' },
    { key: 'created_at', header: 'Created', render: (v) => formatDate(v as string) },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="action-btn" onClick={() => navigate(`/claims/${row.id}`)} title="View">👁️</button>
        <button className="action-btn" onClick={() => handleEditClick(row)} title="Edit">✏️</button>
        <button className="action-btn danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
      </div>
    )},
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Claims</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ New Claim</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" value={filters.status || ''} onChange={e => handleFilterChange('status', e.target.value)}>
            <option value="">All</option>
            {CLAIM_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Type</label>
          <select className="filter-select" value={filters.claim_type || ''} onChange={e => handleFilterChange('claim_type', e.target.value)}>
            <option value="">All</option>
            {CLAIM_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Policyholder</label>
          <input className="filter-input" type="text" placeholder="Search..." onChange={e => handleFilterChange('policyholder_name', e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Sort By</label>
          <select className="filter-select" value={filters.sort_by || 'created_at'} onChange={e => handleFilterChange('sort_by', e.target.value)}>
            <option value="created_at">Created</option>
            <option value="claim_amount">Amount</option>
            <option value="due_date">Due Date</option>
          </select>
        </div>
      </div>
      <div className="card">
        {error && <div className="error">{error}</div>}
        {loading ? (
          <div className="loading"><div className="spinner"></div>Loading claims...</div>
        ) : (
          <>
            <DataTable data={claims} columns={columns} keyField="id" />
            {totalPages > 1 && (
              <div className="pagination">
                <button className="pagination-btn" disabled={filters.page === 1} onClick={() => handlePageChange((filters.page || 1) - 1)}>Prev</button>
                <span className="pagination-info">Page {filters.page} of {totalPages} ({total} total)</span>
                <button className="pagination-btn" disabled={filters.page === totalPages} onClick={() => handlePageChange((filters.page || 1) + 1)}>Next</button>
              </div>
            )}
          </>
        )}
      </div>
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">New Claim</h3>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Policyholder Name</label>
                  <input className="form-input" required value={createForm.policyholder_name} onChange={e => setCreateForm(f => ({ ...f, policyholder_name: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Email</label>
                  <input className="form-input" type="email" required value={createForm.policyholder_email} onChange={e => setCreateForm(f => ({ ...f, policyholder_email: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Policy Number</label>
                  <input className="form-input" required value={createForm.policy_number} onChange={e => setCreateForm(f => ({ ...f, policy_number: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Claim Type</label>
                  <select className="form-select" required value={createForm.claim_type} onChange={e => setCreateForm(f => ({ ...f, claim_type: e.target.value as ClaimType }))}>
                    {CLAIM_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">Claim Amount</label>
                  <input className="form-input" type="number" step="0.01" min="0.01" required value={createForm.claim_amount || ''} onChange={e => setCreateForm(f => ({ ...f, claim_amount: Number(e.target.value) }))} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Incident Date</label>
                  <input className="form-input" type="date" required value={createForm.incident_date} onChange={e => setCreateForm(f => ({ ...f, incident_date: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Description</label>
                  <textarea className="form-textarea" required value={createForm.description} onChange={e => setCreateForm(f => ({ ...f, description: e.target.value }))} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Creating...' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {showEditModal && editingClaim && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Claim</h3>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Policyholder Name</label>
                  <input className="form-input" required value={editForm.policyholder_name || ''} onChange={e => setEditForm(f => ({ ...f, policyholder_name: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Email</label>
                  <input className="form-input" type="email" required value={editForm.policyholder_email || ''} onChange={e => setEditForm(f => ({ ...f, policyholder_email: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Claim Amount</label>
                  <input className="form-input" type="number" step="0.01" min="0.01" required value={editForm.claim_amount || ''} onChange={e => setEditForm(f => ({ ...f, claim_amount: Number(e.target.value) }))} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Description</label>
                  <textarea className="form-textarea" required value={editForm.description || ''} onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}