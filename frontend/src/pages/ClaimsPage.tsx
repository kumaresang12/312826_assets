import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_claims, create_claim, update_claim, delete_claim, submit_claim, list_customers } from '../api-client';
import type { ClaimResponse, ClaimCreateRequest, ClaimUpdateRequest, ClaimListParams, CustomerResponse } from '../types';
import { CLAIM_STATUS_OPTIONS, CLAIM_TYPE_OPTIONS } from '../types';
export default function ClaimsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [claims, setClaims] = useState<ClaimResponse[]>([]);
  const [customers, setCustomers] = useState<CustomerResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<ClaimListParams>({
    search: '',
    customer_id: searchParams.get('customer_id') || undefined,
    status: (searchParams.get('status') as ClaimListParams['status']) || undefined,
    claim_type: (searchParams.get('claim_type') as ClaimListParams['claim_type']) || undefined,
    page: 1,
    page_size: 20
  });
  const [showModal, setShowModal] = useState(false);
  const [editingClaim, setEditingClaim] = useState<ClaimResponse | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [submitting, setSubmitting] = useState<string | null>(null);
  const [form, setForm] = useState<ClaimCreateRequest>({
    customer_id: '',
    claim_type: 'medical',
    service_date: '',
    provider_name: '',
    provider_npi: '',
    diagnosis_code: '',
    procedure_code: '',
    claim_amount: 0,
    description: ''
  });
  const loadClaims = async (params: ClaimListParams) => {
    setLoading(true);
    try {
      const res = await list_claims(params);
      setClaims(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  const loadCustomers = async () => {
    try {
      const res = await list_customers({ page_size: 100 });
      setCustomers(res.items);
    } catch (e) {
      console.error(e);
    }
  };
  useEffect(() => {
    loadCustomers();
  }, []);
  useEffect(() => {
    loadClaims(filters);
  }, [filters]);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const handleSearchChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const timeout = setTimeout(() => {
      setFilters(f => ({ ...f, search: value, page: 1 }));
    }, 300);
    setDebounce(timeout);
  };
  const handleCreate = async () => {
    try {
      await create_claim(form);
      showToast('Claim created successfully', 'success');
      setShowModal(false);
      resetForm();
      loadClaims(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleUpdate = async () => {
    if (!editingClaim) return;
    try {
      const updateData: ClaimUpdateRequest = {
        claim_type: form.claim_type,
        service_date: form.service_date,
        provider_name: form.provider_name,
        provider_npi: form.provider_npi,
        diagnosis_code: form.diagnosis_code,
        procedure_code: form.procedure_code,
        claim_amount: form.claim_amount,
        description: form.description
      };
      await update_claim(editingClaim.id, updateData);
      showToast('Claim updated successfully', 'success');
      setShowModal(false);
      setEditingClaim(null);
      resetForm();
      loadClaims(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this claim?')) return;
    try {
      await delete_claim(id);
      showToast('Claim deleted successfully', 'success');
      loadClaims(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleSubmit = async (id: string) => {
    if (!window.confirm('Are you sure you want to submit this claim for review?')) return;
    setSubmitting(id);
    try {
      await submit_claim(id);
      showToast('Claim submitted successfully', 'success');
      loadClaims(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(null);
    }
  };
  const openEditModal = (claim: ClaimResponse) => {
    setEditingClaim(claim);
    setForm({
      customer_id: claim.customer_id,
      claim_type: claim.claim_type,
      service_date: claim.service_date,
      provider_name: claim.provider_name,
      provider_npi: claim.provider_npi || '',
      diagnosis_code: claim.diagnosis_code || '',
      procedure_code: claim.procedure_code || '',
      claim_amount: claim.claim_amount,
      description: claim.description
    });
    setShowModal(true);
  };
  const resetForm = () => {
    setForm({
      customer_id: '',
      claim_type: 'medical',
      service_date: '',
      provider_name: '',
      provider_npi: '',
      diagnosis_code: '',
      procedure_code: '',
      claim_amount: 0,
      description: ''
    });
  };
  const formatCurrency = (val: number) => `$${val.toFixed(2)}`;
  const columns: Column<ClaimResponse>[] = [
    { key: 'claim_number', header: 'Claim #' },
    { key: 'customer_name', header: 'Customer' },
    { key: 'claim_type', header: 'Type', render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'service_date', header: 'Service Date', render: v => new Date(String(v)).toLocaleDateString() },
    { key: 'claim_amount', header: 'Amount', render: v => formatCurrency(Number(v)) },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill pill-${v}`}>{String(v).replace('_', ' ')}</span> }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Claims</h1>
        <button className="btn btn-primary" onClick={() => { resetForm(); setEditingClaim(null); setShowModal(true); }}>
          + New Claim
        </button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input
            type="text"
            className="filter-input"
            placeholder="Claim # or description..."
            onChange={e => handleSearchChange(e.target.value)}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Customer</label>
          <select
            className="filter-select"
            value={filters.customer_id || ''}
            onChange={e => setFilters(f => ({ ...f, customer_id: e.target.value || undefined, page: 1 }))}
          >
            <option value="">All Customers</option>
            {customers.map(c => <option key={c.id} value={c.id}>{c.full_name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="filter-select"
            value={filters.status || ''}
            onChange={e => setFilters(f => ({ ...f, status: e.target.value as ClaimListParams['status'] || undefined, page: 1 }))}
          >
            <option value="">All</option>
            {CLAIM_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Type</label>
          <select
            className="filter-select"
            value={filters.claim_type || ''}
            onChange={e => setFilters(f => ({ ...f, claim_type: e.target.value as ClaimListParams['claim_type'] || undefined, page: 1 }))}
          >
            <option value="">All</option>
            {CLAIM_TYPE_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>
      <DataTable
        data={claims}
        columns={columns}
        loading={loading}
        onRowClick={row => navigate(`/claims/${row.id}`)}
        emptyMessage="No claims found"
        actions={row => (
          <div className="table-actions">
            {row.status === 'draft' && (
              <button
                className="icon-btn"
                onClick={() => handleSubmit(row.id)}
                title="Submit"
                disabled={submitting === row.id}
              >
                {submitting === row.id ? '⏳' : '📤'}
              </button>
            )}
            <button className="icon-btn" onClick={() => openEditModal(row)} title="Edit">✏️</button>
            {row.status === 'draft' && (
              <button className="icon-btn danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
            )}
          </div>
        )}
      />
      {totalPages > 1 && (
        <div className="pagination">
          <span className="pagination-info">Showing {claims.length} of {total}</span>
          <div className="pagination-buttons">
            <button className="btn btn-secondary btn-sm" disabled={page <= 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
            <span style={{ padding: '0 1rem' }}>Page {page} of {totalPages}</span>
            <button className="btn btn-secondary btn-sm" disabled={page >= totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
          </div>
        </div>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingClaim ? 'Edit Claim' : 'New Claim'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-grid">
                {!editingClaim && (
                  <div className="form-group full-width">
                    <label className="form-label">Customer <span className="required">*</span></label>
                    <select className="form-select" value={form.customer_id} onChange={e => setForm(f => ({ ...f, customer_id: e.target.value }))}>
                      <option value="">Select customer...</option>
                      {customers.map(c => <option key={c.id} value={c.id}>{c.full_name}</option>)}
                    </select>
                  </div>
                )}
                <div className="form-group">
                  <label className="form-label">Claim Type <span className="required">*</span></label>
                  <select className="form-select" value={form.claim_type} onChange={e => setForm(f => ({ ...f, claim_type: e.target.value as ClaimCreateRequest['claim_type'] }))}>
                    {CLAIM_TYPE_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Service Date <span className="required">*</span></label>
                  <input className="form-input" type="date" value={form.service_date} onChange={e => setForm(f => ({ ...f, service_date: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Provider Name <span className="required">*</span></label>
                  <input className="form-input" value={form.provider_name} onChange={e => setForm(f => ({ ...f, provider_name: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Provider NPI</label>
                  <input className="form-input" maxLength={10} value={form.provider_npi || ''} onChange={e => setForm(f => ({ ...f, provider_npi: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Diagnosis Code</label>
                  <input className="form-input" value={form.diagnosis_code || ''} onChange={e => setForm(f => ({ ...f, diagnosis_code: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Procedure Code</label>
                  <input className="form-input" value={form.procedure_code || ''} onChange={e => setForm(f => ({ ...f, procedure_code: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Claim Amount <span className="required">*</span></label>
                  <input className="form-input" type="number" step="0.01" value={form.claim_amount} onChange={e => setForm(f => ({ ...f, claim_amount: Number(e.target.value) }))} />
                </div>
                <div className="form-group full-width">
                  <label className="form-label">Description <span className="required">*</span></label>
                  <textarea className="form-textarea" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={editingClaim ? handleUpdate : handleCreate}>
                {editingClaim ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}