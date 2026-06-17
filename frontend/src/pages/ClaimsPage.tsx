import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_claims, create_claim, update_claim, delete_claim, list_policyholders } from '../api-client';
import type { ClaimResponse, ClaimCreate, ClaimUpdate, ClaimListParams, PolicyholderResponse } from '../types';
import { CLAIM_STATUS_OPTIONS, CLAIM_TYPE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function ClaimsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [claims, setClaims] = useState<ClaimResponse[]>([]);
  const [policyholders, setPolicyholders] = useState<PolicyholderResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ClaimListParams>({
    status: (searchParams.get('status') as ClaimListParams['status']) || undefined,
    search: '',
    page: 1,
    page_size: 20
  });
  const [showModal, setShowModal] = useState(false);
  const [editingClaim, setEditingClaim] = useState<ClaimResponse | null>(null);
  const [form, setForm] = useState<ClaimCreate>({
    policyholder_id: '',
    claim_type: 'health',
    incident_date: '',
    description: '',
    amount: 0
  });
  const [submitting, setSubmitting] = useState(false);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadData = async (params: ClaimListParams) => {
    setLoading(true);
    setError(null);
    try {
      const [claimsRes, phRes] = await Promise.all([list_claims(params), list_policyholders({ page_size: 100 })]);
      setClaims(claimsRes.items);
      setTotal(claimsRes.total);
      setPage(claimsRes.page);
      setPolicyholders(phRes.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(filters);
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const handleSearchChange = (val: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => setFilters(f => ({ ...f, search: val, page: 1 })), 300);
    setDebounce(t);
  };

  const handleCreate = async () => {
    setSubmitting(true);
    try {
      await create_claim(form);
      setShowModal(false);
      setForm({ policyholder_id: '', claim_type: 'health', incident_date: '', description: '', amount: 0 });
      setToast('Claim created successfully');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdate = async () => {
    if (!editingClaim) return;
    setSubmitting(true);
    try {
      const updateData: ClaimUpdate = {
        claim_type: form.claim_type,
        incident_date: form.incident_date,
        description: form.description,
        amount: form.amount
      };
      await update_claim(editingClaim.id, updateData);
      setShowModal(false);
      setEditingClaim(null);
      setToast('Claim updated successfully');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (claim: ClaimResponse) => {
    if (!window.confirm(`Delete claim ${claim.claim_number}?`)) return;
    try {
      await delete_claim(claim.id);
      setToast('Claim deleted');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const openEdit = (claim: ClaimResponse) => {
    setEditingClaim(claim);
    setForm({
      policyholder_id: claim.policyholder_id,
      claim_type: claim.claim_type,
      incident_date: claim.incident_date,
      description: claim.description,
      amount: claim.amount
    });
    setShowModal(true);
  };

  const openCreate = () => {
    setEditingClaim(null);
    setForm({ policyholder_id: policyholders[0]?.id || '', claim_type: 'health', incident_date: '', description: '', amount: 0 });
    setShowModal(true);
  };

  const getStatusPill = (status: string) => {
    const map: Record<string, string> = {
      draft: 'pill-gray', submitted: 'pill-blue', under_review: 'pill-yellow',
      approved: 'pill-green', rejected: 'pill-red', paid: 'pill-purple'
    };
    return <span className={`pill ${map[status] || 'pill-gray'}`}>{status.replace('_', ' ')}</span>;
  };

  const formatCurrency = (val: number) => `$${val.toLocaleString('en-US', { minimumFractionDigits: 2 })}`;
  const formatDate = (d: string) => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

  const columns: Column<ClaimResponse>[] = [
    { key: 'claim_number', header: 'Claim #' },
    { key: 'policyholder_name', header: 'Policyholder' },
    { key: 'claim_type', header: 'Type', render: v => <span style={{ textTransform: 'capitalize' }}>{String(v)}</span> },
    { key: 'amount', header: 'Amount', render: v => formatCurrency(Number(v)) },
    { key: 'status', header: 'Status', render: v => getStatusPill(String(v)) },
    { key: 'incident_date', header: 'Incident Date', render: v => formatDate(String(v)) },
    { key: 'created_at', header: 'Created', render: v => formatDate(String(v)) }
  ];

  const totalPages = Math.ceil(total / 20);

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Claims</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ New Claim</button>
      </div>
      <div className="filters">
        <input
          type="text"
          className="filter-input"
          placeholder="Search claims..."
          defaultValue={filters.search}
          onChange={e => handleSearchChange(e.target.value)}
        />
        <select
          className="filter-select"
          value={filters.status || ''}
          onChange={e => setFilters(f => ({ ...f, status: e.target.value as ClaimListParams['status'] || undefined, page: 1 }))}
        >
          <option value="">All Statuses</option>
          {CLAIM_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select
          className="filter-select"
          value={filters.policyholder_id || ''}
          onChange={e => setFilters(f => ({ ...f, policyholder_id: e.target.value || undefined, page: 1 }))}
        >
          <option value="">All Policyholders</option>
          {policyholders.map(p => <option key={p.id} value={p.id}>{p.first_name} {p.last_name}</option>)}
        </select>
      </div>
      {error && <div className="error">{error}</div>}
      {loading ? <div className="loading">Loading...</div> : (
        <div className="card">
          <DataTable
            data={claims}
            columns={columns}
            actions={(row) => (
              <>
                <button className="icon-btn" onClick={() => navigate(`/claims/${row.id}`)} title="View">👁️</button>
                {row.status === 'draft' && (
                  <>
                    <button className="icon-btn" onClick={() => openEdit(row)} title="Edit">✏️</button>
                    <button className="icon-btn danger" onClick={() => handleDelete(row)} title="Delete">🗑️</button>
                  </>
                )}
              </>
            )}
          />
          {totalPages > 1 && (
            <div className="pagination">
              <button className="btn btn-sm btn-secondary" disabled={page === 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Prev</button>
              <span className="pagination-info">Page {page} of {totalPages}</span>
              <button className="btn btn-sm btn-secondary" disabled={page === totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
            </div>
          )}
        </div>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingClaim ? 'Edit Claim' : 'New Claim'}</h2>
              <button className="icon-btn" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              {!editingClaim && (
                <div className="form-group">
                  <label className="form-label required">Policyholder</label>
                  <select className="form-select" value={form.policyholder_id} onChange={e => setForm(f => ({ ...f, policyholder_id: e.target.value }))}>
                    <option value="">Select...</option>
                    {policyholders.map(p => <option key={p.id} value={p.id}>{p.first_name} {p.last_name}</option>)}
                  </select>
                </div>
              )}
              <div className="form-group">
                <label className="form-label required">Claim Type</label>
                <select className="form-select" value={form.claim_type} onChange={e => setForm(f => ({ ...f, claim_type: e.target.value as ClaimCreate['claim_type'] }))}>
                  {CLAIM_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Incident Date</label>
                <input type="date" className="form-input" value={form.incident_date} onChange={e => setForm(f => ({ ...f, incident_date: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Description</label>
                <textarea className="form-textarea" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Amount</label>
                <input type="number" step="0.01" min="0.01" className="form-input" value={form.amount} onChange={e => setForm(f => ({ ...f, amount: Number(e.target.value) }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={editingClaim ? handleUpdate : handleCreate} disabled={submitting}>
                {submitting ? 'Saving...' : editingClaim ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}