import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_claims, create_claim, update_claim, delete_claim, update_claim_status, assign_claim, list_policyholders, list_users } from '../api-client';
import type { ClaimResponse, ClaimCreate, ClaimUpdate, ClaimListParams, PolicyholderResponse, UserResponse, ClaimStatus, ClaimType } from '../types';
import { CLAIM_STATUS_OPTIONS, CLAIM_TYPE_OPTIONS } from '../types';

export default function ClaimsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [claims, setClaims] = useState<ClaimResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ClaimListParams>({
    search: searchParams.get('search') || '',
    status: (searchParams.get('status') as ClaimStatus) || undefined,
    claim_type: (searchParams.get('claim_type') as ClaimType) || undefined,
    assigned_to_id: searchParams.get('assigned_to_id') || undefined,
    page: 1,
    page_size: 20
  });
  const [totalPages, setTotalPages] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<ClaimResponse | null>(null);
  const [form, setForm] = useState<ClaimCreate>({ policyholder_id: '', claim_type: 'auto', loss_date: '', loss_description: '', loss_amount: 0, loss_location: '' });
  const [policyholders, setPolicyholders] = useState<PolicyholderResponse[]>([]);
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [assignClaimId, setAssignClaimId] = useState<string | null>(null);
  const [assignUserId, setAssignUserId] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadClaims = async (params: ClaimListParams) => {
    setLoading(true);
    try {
      const data = await list_claims(params);
      setClaims(data.items);
      setTotalPages(data.total_pages);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadDropdowns = async () => {
    try {
      const [ph, us] = await Promise.all([list_policyholders({ page_size: 100 }), list_users({ page_size: 100, role: 'claims_processor' })]);
      setPolicyholders(ph.items);
      setUsers(us.items);
    } catch (e) { console.error(e); }
  };

  useEffect(() => { loadClaims(filters); }, [filters]);
  useEffect(() => { loadDropdowns(); }, []);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const formatCurrency = (amt: number) => `$${amt.toLocaleString('en-US', { minimumFractionDigits: 2 })}`;
  const formatDate = (d: string) => new Date(d).toLocaleDateString('en-US');

  const columns: Column<ClaimResponse>[] = [
    { key: 'claim_number', header: 'Claim #' },
    { key: 'policyholder_name', header: 'Policyholder' },
    { key: 'claim_type', header: 'Type', render: v => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'status', header: 'Status', render: (v, row) => (
      <select className="status-select" value={String(v)} onChange={e => handleStatusChange(row.id, e.target.value as ClaimStatus)} onClick={e => e.stopPropagation()}>
        {CLAIM_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
      </select>
    )},
    { key: 'loss_amount', header: 'Amount', render: v => formatCurrency(Number(v)) },
    { key: 'loss_date', header: 'Loss Date', render: v => formatDate(String(v)) },
    { key: 'assigned_to_name', header: 'Assigned To', render: v => v || '-' },
    { key: 'created_at', header: 'Created', render: v => formatDate(String(v)) },
  ];

  const handleStatusChange = async (id: string, status: ClaimStatus) => {
    try {
      await update_claim_status(id, status);
      setClaims(prev => prev.map(c => c.id === id ? { ...c, status } : c));
      setToast('Status updated');
    } catch (e) { setToast((e as Error).message); }
  };

  const openCreate = () => {
    setEditItem(null);
    setForm({ policyholder_id: policyholders[0]?.id || '', claim_type: 'auto', loss_date: '', loss_description: '', loss_amount: 0, loss_location: '' });
    setShowModal(true);
  };

  const openEdit = (item: ClaimResponse) => {
    setEditItem(item);
    setForm({ policyholder_id: item.policyholder_id, claim_type: item.claim_type, loss_date: item.loss_date, loss_description: item.loss_description, loss_amount: item.loss_amount, loss_location: item.loss_location || '' });
    setShowModal(true);
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      if (editItem) {
        const updateData: ClaimUpdate = { loss_description: form.loss_description, loss_amount: form.loss_amount, loss_location: form.loss_location };
        const updated = await update_claim(editItem.id, updateData);
        setClaims(prev => prev.map(c => c.id === editItem.id ? updated : c));
        setToast('Claim updated');
      } else {
        const created = await create_claim(form);
        setClaims(prev => [created, ...prev]);
        setToast('Claim created');
      }
      setShowModal(false);
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };

  const handleDelete = async (item: ClaimResponse) => {
    if (item.status !== 'draft') { setToast('Only draft claims can be deleted'); return; }
    if (!window.confirm('Delete this claim?')) return;
    try {
      await delete_claim(item.id);
      setClaims(prev => prev.filter(c => c.id !== item.id));
      setToast('Claim deleted');
    } catch (e) { setToast((e as Error).message); }
  };

  const openAssign = (id: string) => {
    setAssignClaimId(id);
    setAssignUserId(users[0]?.id || '');
    setShowAssignModal(true);
  };

  const handleAssign = async () => {
    if (!assignClaimId) return;
    setSubmitting(true);
    try {
      const updated = await assign_claim(assignClaimId, assignUserId);
      setClaims(prev => prev.map(c => c.id === assignClaimId ? updated : c));
      setShowAssignModal(false);
      setToast('Claim assigned');
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };

  let debounceTimer: ReturnType<typeof setTimeout> | null = null;
  const handleSearch = (value: string) => {
    if (debounceTimer) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => setFilters(f => ({ ...f, search: value, page: 1 })), 300);
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Claims</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ New Claim</button>
      </div>
      <div className="filters">
        <input className="filter-input" placeholder="Search claims..." defaultValue={filters.search} onChange={e => handleSearch(e.target.value)} />
        <select className="filter-input" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as ClaimStatus || undefined, page: 1 }))}>
          <option value="">All Statuses</option>
          {CLAIM_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-input" value={filters.claim_type || ''} onChange={e => setFilters(f => ({ ...f, claim_type: e.target.value as ClaimType || undefined, page: 1 }))}>
          <option value="">All Types</option>
          {CLAIM_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
        <select className="filter-input" value={filters.assigned_to_id || ''} onChange={e => setFilters(f => ({ ...f, assigned_to_id: e.target.value || undefined, page: 1 }))}>
          <option value="">All Processors</option>
          {users.map(u => <option key={u.id} value={u.id}>{u.first_name} {u.last_name}</option>)}
        </select>
      </div>
      {error && <div className="error">{error}</div>}
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : (
          <DataTable
            data={claims}
            columns={columns}
            onRowClick={row => navigate(`/claims/${row.id}`)}
            actions={row => (
              <div className="action-btns">
                <button className="btn btn-sm btn-secondary" onClick={() => navigate(`/claims/${row.id}`)}>View</button>
                <button className="icon-btn" onClick={() => openEdit(row)} title="Edit">✏️</button>
                <button className="icon-btn" onClick={() => openAssign(row.id)} title="Assign">👤</button>
                <button className="icon-btn danger" onClick={() => handleDelete(row)} title="Delete">🗑️</button>
              </div>
            )}
          />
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
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Claim' : 'New Claim'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              {!editItem && (
                <div className="form-group">
                  <label className="form-label required">Policyholder</label>
                  <select className="form-select" value={form.policyholder_id} onChange={e => setForm(f => ({ ...f, policyholder_id: e.target.value }))}>
                    {policyholders.map(p => <option key={p.id} value={p.id}>{p.first_name} {p.last_name} ({p.policy_number})</option>)}
                  </select>
                </div>
              )}
              {!editItem && (
                <div className="form-group">
                  <label className="form-label required">Claim Type</label>
                  <select className="form-select" value={form.claim_type} onChange={e => setForm(f => ({ ...f, claim_type: e.target.value as ClaimType }))}>
                    {CLAIM_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
              )}
              {!editItem && (
                <div className="form-group">
                  <label className="form-label required">Loss Date</label>
                  <input className="form-input" type="date" value={form.loss_date} onChange={e => setForm(f => ({ ...f, loss_date: e.target.value }))} />
                </div>
              )}
              <div className="form-group">
                <label className="form-label required">Loss Description</label>
                <textarea className="form-textarea" value={form.loss_description} onChange={e => setForm(f => ({ ...f, loss_description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Loss Amount ($)</label>
                <input className="form-input" type="number" min="0" step="0.01" value={form.loss_amount} onChange={e => setForm(f => ({ ...f, loss_amount: parseFloat(e.target.value) || 0 }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Loss Location</label>
                <input className="form-input" value={form.loss_location || ''} onChange={e => setForm(f => ({ ...f, loss_location: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {showAssignModal && (
        <div className="modal-overlay" onClick={() => setShowAssignModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Assign Claim</h2>
              <button className="modal-close" onClick={() => setShowAssignModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Assign To</label>
                <select className="form-select" value={assignUserId} onChange={e => setAssignUserId(e.target.value)}>
                  {users.map(u => <option key={u.id} value={u.id}>{u.first_name} {u.last_name}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowAssignModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleAssign} disabled={submitting}>{submitting ? 'Assigning...' : 'Assign'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}