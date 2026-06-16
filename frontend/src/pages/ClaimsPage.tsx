import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_claims, create_claim, delete_claim, list_patients } from '../api-client';
import type { ClaimResponse, ClaimCreate, ClaimListParams, ClaimStatus, PatientResponse } from '../types';
import { CLAIM_STATUS_OPTIONS } from '../types';
const formatDate = (d: string) => new Date(d).toLocaleDateString('en-US');
const formatCurrency = (n: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n);
export default function ClaimsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [claims, setClaims] = useState<ClaimResponse[]>([]);
  const [patients, setPatients] = useState<PatientResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const initialStatus = searchParams.get('status') as ClaimStatus || undefined;
  const [filters, setFilters] = useState<ClaimListParams>({ page: 1, page_size: 20, status: initialStatus });
  const [searchInput, setSearchInput] = useState('');
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<ClaimCreate>({ patient_id: '', service_date: '', provider_npi: '', facility_npi: '', place_of_service_code: '' });
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<{ type: string; message: string } | null>(null);
  const loadData = useCallback(async (params: ClaimListParams) => {
    setLoading(true);
    try {
      const res = await list_claims(params);
      setClaims(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      setToast({ type: 'error', message: (e as Error).message });
    } finally {
      setLoading(false);
    }
  }, []);
  const loadPatients = async () => {
    try {
      const res = await list_patients({ page_size: 100 });
      setPatients(res.items);
    } catch (e) { console.error(e); }
  };
  useEffect(() => { loadData(filters); }, [filters, loadData]);
  useEffect(() => { loadPatients(); }, []);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 5000); return () => clearTimeout(t); } }, [toast]);
  const handleSearch = (value: string) => {
    setSearchInput(value);
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => { setFilters(f => ({ ...f, search: value || undefined, page: 1 })); }, 300));
  };
  const openCreateModal = () => {
    setForm({ patient_id: '', service_date: new Date().toISOString().split('T')[0], provider_npi: '', facility_npi: '', place_of_service_code: '11' });
    setModalOpen(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await create_claim(form);
      loadData(filters);
      setModalOpen(false);
      setToast({ type: 'success', message: 'Claim created successfully' });
    } catch (e) {
      setToast({ type: 'error', message: (e as Error).message });
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this record?')) return;
    try {
      await delete_claim(id);
      setClaims(cs => cs.filter(c => c.id !== id));
      setToast({ type: 'success', message: 'Claim deleted successfully' });
    } catch (e) {
      setToast({ type: 'error', message: (e as Error).message });
    }
  };
  const getStatusPill = (status: ClaimStatus) => {
    const map: Record<string, string> = { draft: 'pill-gray', submitted: 'pill-blue', accepted: 'pill-cyan', rejected: 'pill-danger', paid: 'pill-success', denied: 'pill-danger', appealed: 'pill-orange' };
    return <span className={`pill ${map[status] || 'pill-gray'}`}>{status}</span>;
  };
  const columns: Column<ClaimResponse>[] = [
    { key: 'claim_number', header: 'Claim #' },
    { key: 'patient_name', header: 'Patient' },
    { key: 'service_date', header: 'Service Date', render: v => formatDate(v as string) },
    { key: 'provider_name', header: 'Provider', render: (v, r) => (v as string) || r.provider_npi },
    { key: 'status', header: 'Status', render: v => getStatusPill(v as ClaimStatus) },
    { key: 'total_charge_amount', header: 'Total Charged', render: v => <span className="amount">{formatCurrency(v as number)}</span> },
    { key: 'total_paid_amount', header: 'Total Paid', render: v => <span className="amount amount-positive">{formatCurrency(v as number)}</span> },
    { key: 'patient_responsibility', header: 'Balance', render: (_, r) => <span className={`amount ${r.total_charge_amount - r.total_paid_amount > 0 ? 'amount-negative' : ''}`}>{formatCurrency(r.total_charge_amount - r.total_paid_amount)}</span> },
    { key: 'id', header: 'Actions', render: (_, r) => (
      <div className="table-actions">
        <button className="btn btn-sm btn-secondary" onClick={() => navigate(`/claims/${r.id}`)}>View</button>
        {r.status === 'draft' && <button className="btn btn-sm btn-icon" onClick={() => handleDelete(r.id)}>🗑️</button>}
      </div>
    )}
  ];
  return (
    <div>
      {toast && <div className="toast-container"><div className={`toast toast-${toast.type}`}>{toast.message}</div></div>}
      <div className="page-header">
        <h2 className="page-title">Claims</h2>
        <button className="btn btn-primary" onClick={openCreateModal}>+ New Claim</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input type="text" className="input input-search" placeholder="Claim # or patient..." value={searchInput} onChange={e => handleSearch(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as ClaimStatus || undefined, page: 1 }))}>
            <option value="">All</option>
            {CLAIM_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">From Date</label>
          <input type="date" className="input" value={filters.date_from || ''} onChange={e => setFilters(f => ({ ...f, date_from: e.target.value || undefined, page: 1 }))} />
        </div>
        <div className="filter-group">
          <label className="filter-label">To Date</label>
          <input type="date" className="input" value={filters.date_to || ''} onChange={e => setFilters(f => ({ ...f, date_to: e.target.value || undefined, page: 1 }))} />
        </div>
      </div>
      <div className="card">
        <DataTable data={claims} columns={columns} loading={loading} emptyMessage="No claims found" />
        {!loading && totalPages > 1 && (
          <div className="pagination">
            <div className="pagination-info">Showing {claims.length} of {total} claims</div>
            <div className="pagination-controls">
              <button className="btn btn-sm btn-secondary" disabled={page <= 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
              <span style={{ padding: '0 12px' }}>Page {page} of {totalPages}</span>
              <button className="btn btn-sm btn-secondary" disabled={page >= totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
            </div>
          </div>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Create New Claim</h3><button className="modal-close" onClick={() => setModalOpen(false)}>×</button></div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Patient <span className="required">*</span></label>
                  <select className="form-select" required value={form.patient_id} onChange={e => setForm({ ...form, patient_id: e.target.value })}>
                    <option value="">Select patient...</option>
                    {patients.map(p => <option key={p.id} value={p.id}>{p.last_name}, {p.first_name} ({p.mrn})</option>)}
                  </select>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Service Date <span className="required">*</span></label>
                    <input type="date" className="form-input" required value={form.service_date} onChange={e => setForm({ ...form, service_date: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Service End Date</label>
                    <input type="date" className="form-input" value={form.service_end_date || ''} onChange={e => setForm({ ...form, service_end_date: e.target.value || undefined })} />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Provider NPI <span className="required">*</span></label>
                    <input type="text" className="form-input" required maxLength={10} value={form.provider_npi} onChange={e => setForm({ ...form, provider_npi: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Provider Name</label>
                    <input type="text" className="form-input" value={form.provider_name || ''} onChange={e => setForm({ ...form, provider_name: e.target.value })} />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Facility NPI <span className="required">*</span></label>
                    <input type="text" className="form-input" required maxLength={10} value={form.facility_npi} onChange={e => setForm({ ...form, facility_npi: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Facility Name</label>
                    <input type="text" className="form-input" value={form.facility_name || ''} onChange={e => setForm({ ...form, facility_name: e.target.value })} />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Place of Service <span className="required">*</span></label>
                    <input type="text" className="form-input" required maxLength={2} value={form.place_of_service_code} onChange={e => setForm({ ...form, place_of_service_code: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Primary Diagnosis (ICD-10)</label>
                    <input type="text" className="form-input" maxLength={10} value={form.primary_diagnosis_code || ''} onChange={e => setForm({ ...form, primary_diagnosis_code: e.target.value })} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm({ ...form, notes: e.target.value })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? <span className="loading-spinner" /> : 'Create Claim'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}