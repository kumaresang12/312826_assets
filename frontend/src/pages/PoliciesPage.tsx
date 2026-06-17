import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_policies, create_policy, update_policy, delete_policy } from '../api-client';
import type { PolicyResponse, PolicyListParams, PolicyCreateRequest, PolicyUpdateRequest } from '../types';
import { POLICY_TYPE_OPTIONS, POLICY_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
const formatCurrency = (n: number) => `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const formatDate = (d: string) => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
const statusPill = (s: string) => {
  const map: Record<string, string> = { active: 'pill-green', expired: 'pill-gray', cancelled: 'pill-red' };
  return <span className={`pill ${map[s] || 'pill-gray'}`}>{s}</span>;
};
const typePill = (t: string) => {
  const map: Record<string, string> = { health: 'pill-teal', property: 'pill-indigo', auto: 'pill-amber', life: 'pill-pink' };
  return <span className={`pill ${map[t] || 'pill-gray'}`}>{t}</span>;
};
export default function PoliciesPage() {
  const navigate = useNavigate();
  const [policies, setPolicies] = useState<PolicyResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<PolicyListParams>({ page: 1, page_size: 20 });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingPolicy, setEditingPolicy] = useState<PolicyResponse | null>(null);
  const [createForm, setCreateForm] = useState<PolicyCreateRequest>({ policy_type: 'health', holder_name: '', holder_email: '', premium_amount: 0, coverage_amount: 0, effective_date: '', expiration_date: '' });
  const [editForm, setEditForm] = useState<PolicyUpdateRequest>({});
  const [submitting, setSubmitting] = useState(false);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (p: PolicyListParams) => {
    setLoading(true);
    try {
      const res = await list_policies(p);
      setPolicies(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(filters); }, [filters]);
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
      await create_policy(createForm);
      showToast('Policy created successfully', 'success');
      setShowCreateModal(false);
      setCreateForm({ policy_type: 'health', holder_name: '', holder_email: '', premium_amount: 0, coverage_amount: 0, effective_date: '', expiration_date: '' });
      loadData(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const handleEdit = async () => {
    if (!editingPolicy) return;
    setSubmitting(true);
    try {
      await update_policy(editingPolicy.id, editForm);
      showToast('Policy updated successfully', 'success');
      setShowEditModal(false);
      setEditingPolicy(null);
      loadData(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (policy: PolicyResponse) => {
    if (!window.confirm(`Delete policy ${policy.policy_number}?`)) return;
    try {
      await delete_policy(policy.id);
      showToast('Policy deleted successfully', 'success');
      loadData(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const openEdit = (policy: PolicyResponse) => {
    setEditingPolicy(policy);
    setEditForm({ holder_name: policy.holder_name, holder_email: policy.holder_email, holder_phone: policy.holder_phone, holder_address: policy.holder_address, premium_amount: policy.premium_amount, coverage_amount: policy.coverage_amount, deductible_amount: policy.deductible_amount, expiration_date: policy.expiration_date, status: policy.status });
    setShowEditModal(true);
  };
  const columns: Column<PolicyResponse>[] = [
    { key: 'policy_number', header: 'Policy #' },
    { key: 'holder_name', header: 'Holder' },
    { key: 'policy_type', header: 'Type', render: v => typePill(String(v)) },
    { key: 'status', header: 'Status', render: v => statusPill(String(v)) },
    { key: 'premium_amount', header: 'Premium', render: v => formatCurrency(Number(v)) },
    { key: 'coverage_amount', header: 'Coverage', render: v => formatCurrency(Number(v)) },
    { key: 'expiration_date', header: 'Expires', render: v => formatDate(String(v)) },
    { key: 'claims_count', header: 'Claims' },
    { key: 'id' as keyof PolicyResponse, header: 'Actions', render: (_, row) => (
      <div className="actions-cell">
        <button className="action-btn" onClick={e => { e.stopPropagation(); openEdit(row); }} title="Edit">✏️</button>
        <button className="action-btn danger" onClick={e => { e.stopPropagation(); handleDelete(row); }} title="Delete">🗑️</button>
      </div>
    )},
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Policies</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ New Policy</button>
      </div>
      <div className="filters-bar">
        <input type="text" className="search-input" placeholder="Search policies..." onChange={e => handleSearch(e.target.value)} />
        <select className="filter-select" value={filters.policy_type || ''} onChange={e => setFilters(f => ({ ...f, policy_type: e.target.value as PolicyListParams['policy_type'] || undefined, page: 1 }))}>
          <option value="">All Types</option>
          {POLICY_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
        <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as PolicyListParams['status'] || undefined, page: 1 }))}>
          <option value="">All Status</option>
          {POLICY_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      <div className="card">
        <DataTable<PolicyResponse> data={policies} columns={columns} loading={loading} onRowClick={p => navigate(`/policies/${p.id}`)} emptyMessage="No policies found" />
        {totalPages > 1 && (
          <div className="pagination">
            <div className="pagination-info">Showing {policies.length} of {total} policies</div>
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
            <div className="modal-header"><h2 className="modal-title">New Policy</h2><button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Policy Type <span className="required">*</span></label>
                <select className="form-select" value={createForm.policy_type} onChange={e => setCreateForm(f => ({ ...f, policy_type: e.target.value as PolicyCreateRequest['policy_type'] }))}>
                  {POLICY_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Holder Name <span className="required">*</span></label>
                <input type="text" className="form-input" value={createForm.holder_name} onChange={e => setCreateForm(f => ({ ...f, holder_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Holder Email <span className="required">*</span></label>
                <input type="email" className="form-input" value={createForm.holder_email} onChange={e => setCreateForm(f => ({ ...f, holder_email: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Holder Phone</label>
                <input type="text" className="form-input" value={createForm.holder_phone || ''} onChange={e => setCreateForm(f => ({ ...f, holder_phone: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Holder Address</label>
                <textarea className="form-textarea" value={createForm.holder_address || ''} onChange={e => setCreateForm(f => ({ ...f, holder_address: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Premium Amount <span className="required">*</span></label>
                <input type="number" className="form-input" value={createForm.premium_amount} onChange={e => setCreateForm(f => ({ ...f, premium_amount: Number(e.target.value) }))} min="0.01" step="0.01" />
              </div>
              <div className="form-group">
                <label className="form-label">Coverage Amount <span className="required">*</span></label>
                <input type="number" className="form-input" value={createForm.coverage_amount} onChange={e => setCreateForm(f => ({ ...f, coverage_amount: Number(e.target.value) }))} min="0.01" step="0.01" />
              </div>
              <div className="form-group">
                <label className="form-label">Deductible Amount</label>
                <input type="number" className="form-input" value={createForm.deductible_amount || 0} onChange={e => setCreateForm(f => ({ ...f, deductible_amount: Number(e.target.value) }))} min="0" step="0.01" />
              </div>
              <div className="form-group">
                <label className="form-label">Effective Date <span className="required">*</span></label>
                <input type="date" className="form-input" value={createForm.effective_date} onChange={e => setCreateForm(f => ({ ...f, effective_date: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Expiration Date <span className="required">*</span></label>
                <input type="date" className="form-input" value={createForm.expiration_date} onChange={e => setCreateForm(f => ({ ...f, expiration_date: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={submitting || !createForm.holder_name || !createForm.holder_email || !createForm.effective_date || !createForm.expiration_date}>{submitting ? 'Creating...' : 'Create Policy'}</button>
            </div>
          </div>
        </div>
      )}
      {showEditModal && editingPolicy && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Edit Policy</h2><button className="modal-close" onClick={() => setShowEditModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Holder Name</label>
                <input type="text" className="form-input" value={editForm.holder_name || ''} onChange={e => setEditForm(f => ({ ...f, holder_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Holder Email</label>
                <input type="email" className="form-input" value={editForm.holder_email || ''} onChange={e => setEditForm(f => ({ ...f, holder_email: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Holder Phone</label>
                <input type="text" className="form-input" value={editForm.holder_phone || ''} onChange={e => setEditForm(f => ({ ...f, holder_phone: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Holder Address</label>
                <textarea className="form-textarea" value={editForm.holder_address || ''} onChange={e => setEditForm(f => ({ ...f, holder_address: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Premium Amount</label>
                <input type="number" className="form-input" value={editForm.premium_amount || ''} onChange={e => setEditForm(f => ({ ...f, premium_amount: Number(e.target.value) }))} min="0.01" step="0.01" />
              </div>
              <div className="form-group">
                <label className="form-label">Coverage Amount</label>
                <input type="number" className="form-input" value={editForm.coverage_amount || ''} onChange={e => setEditForm(f => ({ ...f, coverage_amount: Number(e.target.value) }))} min="0.01" step="0.01" />
              </div>
              <div className="form-group">
                <label className="form-label">Deductible Amount</label>
                <input type="number" className="form-input" value={editForm.deductible_amount || ''} onChange={e => setEditForm(f => ({ ...f, deductible_amount: Number(e.target.value) }))} min="0" step="0.01" />
              </div>
              <div className="form-group">
                <label className="form-label">Expiration Date</label>
                <input type="date" className="form-input" value={editForm.expiration_date || ''} onChange={e => setEditForm(f => ({ ...f, expiration_date: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={editForm.status || ''} onChange={e => setEditForm(f => ({ ...f, status: e.target.value as PolicyUpdateRequest['status'] }))}>
                  {POLICY_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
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