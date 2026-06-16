import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_claims, create_claim, delete_claim, submit_claim, list_patients } from '../api-client';
import type { Claim, ClaimCreate, ClaimListParams, ClaimStatus, Patient } from '../types';
import { CLAIM_STATUS_OPTIONS } from '../types';

export default function ClaimsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [claims, setClaims] = useState<Claim[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const initialStatus = searchParams.get('status') as ClaimStatus | null;
  const initialPatientId = searchParams.get('patient_id') || undefined;
  const [filters, setFilters] = useState<ClaimListParams>({
    page: 1,
    page_size: 20,
    status: initialStatus || undefined,
    patient_id: initialPatientId,
  });
  const [sortBy, setSortBy] = useState<string>('created_at');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [showModal, setShowModal] = useState(false);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [form, setForm] = useState<ClaimCreate>({
    patient_id: '',
    service_date: '',
    diagnosis_codes: [],
    payer_id: '',
    payer_name: '',
    provider_npi: '',
    provider_name: '',
  });
  const [diagnosisInput, setDiagnosisInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [submitting, setSubmitting] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadData = async (params: ClaimListParams = filters) => {
    setLoading(true);
    try {
      const res = await list_claims({ ...params, sort_by: sortBy as ClaimListParams['sort_by'], order: sortOrder });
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

  const loadPatients = async () => {
    try {
      const res = await list_patients({ page_size: 100 });
      setPatients(res.items);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadData();
  }, [filters, sortBy, sortOrder]);

  useEffect(() => {
    loadPatients();
  }, []);

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const handleSearch = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    const timeout = setTimeout(() => {
      setFilters((f) => ({ ...f, search: value || undefined, page: 1 }));
    }, 300);
    setSearchDebounce(timeout);
  };

  const handleSort = (key: string) => {
    if (sortBy === key) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(key);
      setSortOrder('asc');
    }
  };

  const openCreateModal = () => {
    setForm({
      patient_id: '',
      service_date: '',
      diagnosis_codes: [],
      payer_id: '',
      payer_name: '',
      provider_npi: '',
      provider_name: '',
    });
    setDiagnosisInput('');
    setShowModal(true);
  };

  const handleAddDiagnosis = () => {
    if (diagnosisInput.trim() && form.diagnosis_codes.length < 12) {
      setForm((f) => ({ ...f, diagnosis_codes: [...f.diagnosis_codes, diagnosisInput.trim().toUpperCase()] }));
      setDiagnosisInput('');
    }
  };

  const handleRemoveDiagnosis = (idx: number) => {
    setForm((f) => ({ ...f, diagnosis_codes: f.diagnosis_codes.filter((_, i) => i !== idx) }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.diagnosis_codes.length === 0) {
      showToast('At least one diagnosis code is required', 'error');
      return;
    }
    setSaving(true);
    try {
      const newClaim = await create_claim(form);
      showToast('Claim created successfully', 'success');
      setShowModal(false);
      navigate(`/claims/${newClaim.id}`);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (claim: Claim) => {
    if (claim.status !== 'draft') {
      showToast('Only draft claims can be deleted', 'error');
      return;
    }
    if (!window.confirm(`Delete claim ${claim.claim_number}?`)) return;
    try {
      await delete_claim(claim.id);
      showToast('Claim deleted successfully', 'success');
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };

  const handleSubmitClaim = async (claim: Claim) => {
    if (!window.confirm(`Submit claim ${claim.claim_number} to clearinghouse?`)) return;
    setSubmitting(claim.id);
    try {
      const result = await submit_claim(claim.id);
      if (result.submission_status === 'accepted') {
        showToast(`Claim submitted successfully. Tracking ID: ${result.clearinghouse_tracking_id}`, 'success');
      } else {
        showToast(`Submission rejected: ${result.errors?.join(', ') || 'Unknown error'}`, 'error');
      }
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(null);
    }
  };

  const getStatusPill = (status: ClaimStatus) => {
    const colors: Record<ClaimStatus, string> = {
      draft: 'gray',
      submitted: 'blue',
      accepted: 'teal',
      rejected: 'orange',
      paid: 'green',
      denied: 'red',
      appealed: 'purple',
    };
    return <span className={`pill ${colors[status]}`}>{status}</span>;
  };

  const formatDate = (date: string) => {
    const d = new Date(date);
    return `${(d.getMonth() + 1).toString().padStart(2, '0')}/${d.getDate().toString().padStart(2, '0')}/${d.getFullYear()}`;
  };

  const formatCurrency = (val: number | null) => {
    if (val === null) return '—';
    return `$${val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  const columns: Column<Claim>[] = [
    { key: 'claim_number', header: 'Claim #' },
    { key: 'patient_name', header: 'Patient Name' },
    { key: 'service_date', header: 'Service Date', render: (v) => formatDate(v as string) },
    { key: 'payer_name', header: 'Payer' },
    { key: 'total_amount', header: 'Total Amount', render: (v) => <span className="currency">{formatCurrency(v as number)}</span> },
    { key: 'paid_amount', header: 'Paid Amount', render: (v) => <span className="currency">{formatCurrency(v as number | null)}</span> },
    { key: 'status', header: 'Status', render: (v) => getStatusPill(v as ClaimStatus) },
    {
      key: 'id',
      header: 'Actions',
      sortable: false,
      render: (_, row) => (
        <div className="actions-cell">
          <button className="action-btn" onClick={() => navigate(`/claims/${row.id}`)} title="View">👁️</button>
          {row.status === 'draft' && (
            <>
              <button
                className="action-btn success"
                onClick={() => handleSubmitClaim(row)}
                disabled={submitting === row.id}
                title="Submit"
              >
                {submitting === row.id ? '⏳' : '📤'}
              </button>
              <button className="action-btn danger" onClick={() => handleDelete(row)} title="Delete">🗑️</button>
            </>
          )}
        </div>
      ),
    },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Claims</h1>
          <p className="page-subtitle">Manage insurance claims and submissions</p>
        </div>
        <button className="btn btn-primary" onClick={openCreateModal}>+ New Claim</button>
      </div>

      <div className="filters-bar">
        <div className="search-input">
          <input
            type="text"
            placeholder="Search by claim # or patient..."
            onChange={(e) => handleSearch(e.target.value)}
          />
        </div>
        <select
          className="filter-select"
          value={filters.status || ''}
          onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value as ClaimStatus || undefined, page: 1 }))}
        >
          <option value="">All Statuses</option>
          {CLAIM_STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>
          ))}
        </select>
        <input
          type="date"
          className="date-input"
          placeholder="From"
          value={filters.date_from || ''}
          onChange={(e) => setFilters((f) => ({ ...f, date_from: e.target.value || undefined, page: 1 }))}
        />
        <input
          type="date"
          className="date-input"
          placeholder="To"
          value={filters.date_to || ''}
          onChange={(e) => setFilters((f) => ({ ...f, date_to: e.target.value || undefined, page: 1 }))}
        />
      </div>

      <DataTable
        data={claims}
        columns={columns}
        keyField="id"
        loading={loading}
        emptyMessage="No claims found"
        sortBy={sortBy}
        sortOrder={sortOrder}
        onSort={handleSort}
      />

      <div className="pagination">
        <div className="pagination-info">
          Showing {claims.length} of {total} claims
        </div>
        <div className="pagination-controls">
          <button className="pagination-btn" disabled={page <= 1} onClick={() => setFilters((f) => ({ ...f, page: page - 1 }))}>
            Previous
          </button>
          {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
            const p = Math.max(1, page - 2) + i;
            if (p > totalPages) return null;
            return (
              <button
                key={p}
                className={`pagination-btn ${p === page ? 'active' : ''}`}
                onClick={() => setFilters((f) => ({ ...f, page: p }))}
              >
                {p}
              </button>
            );
          })}
          <button className="pagination-btn" disabled={page >= totalPages} onClick={() => setFilters((f) => ({ ...f, page: page + 1 }))}>
            Next
          </button>
        </div>
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">New Claim</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group full-width">
                    <label className="form-label">Patient <span className="required">*</span></label>
                    <select
                      className="form-input"
                      value={form.patient_id}
                      onChange={(e) => setForm((f) => ({ ...f, patient_id: e.target.value }))}
                      required
                    >
                      <option value="">Select patient...</option>
                      {patients.map((p) => (
                        <option key={p.id} value={p.id}>{p.last_name}, {p.first_name} (MRN: {p.mrn})</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Service Date <span className="required">*</span></label>
                    <input
                      type="date"
                      className="form-input"
                      value={form.service_date}
                      onChange={(e) => setForm((f) => ({ ...f, service_date: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Payer ID <span className="required">*</span></label>
                    <input
                      type="text"
                      className="form-input"
                      value={form.payer_id}
                      onChange={(e) => setForm((f) => ({ ...f, payer_id: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Payer Name <span className="required">*</span></label>
                    <input
                      type="text"
                      className="form-input"
                      value={form.payer_name}
                      onChange={(e) => setForm((f) => ({ ...f, payer_name: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Provider NPI <span className="required">*</span></label>
                    <input
                      type="text"
                      className="form-input"
                      maxLength={10}
                      value={form.provider_npi}
                      onChange={(e) => setForm((f) => ({ ...f, provider_npi: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Provider Name <span className="required">*</span></label>
                    <input
                      type="text"
                      className="form-input"
                      value={form.provider_name}
                      onChange={(e) => setForm((f) => ({ ...f, provider_name: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Facility NPI</label>
                    <input
                      type="text"
                      className="form-input"
                      maxLength={10}
                      value={form.facility_npi || ''}
                      onChange={(e) => setForm((f) => ({ ...f, facility_npi: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Facility Name</label>
                    <input
                      type="text"
                      className="form-input"
                      value={form.facility_name || ''}
                      onChange={(e) => setForm((f) => ({ ...f, facility_name: e.target.value }))}
                    />
                  </div>
                  <div className="form-group full-width">
                    <label className="form-label">Diagnosis Codes (ICD-10) <span className="required">*</span></label>
                    <div className="multi-input">
                      {form.diagnosis_codes.map((code, idx) => (
                        <span key={idx} className="multi-input-tag">
                          {code}
                          <button type="button" className="multi-input-remove" onClick={() => handleRemoveDiagnosis(idx)}>×</button>
                        </span>
                      ))}
                      <input
                        type="text"
                        placeholder="Add code & press Enter"
                        value={diagnosisInput}
                        onChange={(e) => setDiagnosisInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddDiagnosis();
                          }
                        }}
                      />
                    </div>
                  </div>
                  <div className="form-group full-width">
                    <label className="form-label">Notes</label>
                    <textarea
                      className="form-input"
                      value={form.notes || ''}
                      onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Creating...' : 'Create Claim'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.type}`}>
          <span className="toast-message">{toast.message}</span>
          <button className="toast-close" onClick={() => setToast(null)}>×</button>
        </div>
      )}
    </div>
  );
}