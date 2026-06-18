import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_applications, create_application, update_application, delete_application } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { ApplicationResponse, ApplicationCreate, ApplicationUpdate, ApplicationListParams, ApplicationStatus, LoanPurpose, LoanTerm } from '../types';
import { APPLICATION_STATUS_OPTIONS, LOAN_PURPOSE_OPTIONS, LOAN_TERM_OPTIONS } from '../types';
const US_STATES = ['AL','AK','AZ','AR','CA','CO','CT','DE','FL','GA','HI','ID','IL','IN','IA','KS','KY','LA','ME','MD','MA','MI','MN','MS','MO','MT','NE','NV','NH','NJ','NM','NY','NC','ND','OH','OK','OR','PA','RI','SC','SD','TN','TX','UT','VT','VA','WA','WV','WI','WY'];
export default function ApplicationsPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [applications, setApplications] = useState<ApplicationResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(20);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [filters, setFilters] = useState<ApplicationListParams>({
    status: (searchParams.get('status') as ApplicationStatus) || undefined,
    applicant_email: searchParams.get('applicant_email') || undefined,
    min_amount: searchParams.get('min_amount') ? Number(searchParams.get('min_amount')) : undefined,
    max_amount: searchParams.get('max_amount') ? Number(searchParams.get('max_amount')) : undefined
  });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingApp, setEditingApp] = useState<ApplicationResponse | null>(null);
  const [createStep, setCreateStep] = useState(1);
  const [createForm, setCreateForm] = useState<ApplicationCreate>({
    applicant_first_name: '', applicant_last_name: '', applicant_email: '', applicant_phone: '',
    applicant_dob: '', applicant_ssn: '', address_street: '', address_city: '', address_state: 'CA',
    address_zip: '', employer_name: '', job_title: '', employment_start_date: '', annual_income: 50000,
    requested_amount: 10000, loan_purpose: 'debt_consolidation', loan_term_months: 36
  });
  const [editForm, setEditForm] = useState<ApplicationUpdate>({});
  const [submitting, setSubmitting] = useState(false);
  const loadData = async (params: ApplicationListParams, pg: number) => {
    setLoading(true);
    try {
      const res = await list_applications({ ...params, page: pg, page_size: pageSize });
      setApplications(res.items);
      setTotal(res.total);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(filters, page); }, [filters, page]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleFilterChange = (key: keyof ApplicationListParams, value: string) => {
    const newFilters = { ...filters };
    if (value === '' || value === 'all') {
      delete newFilters[key];
    } else if (key === 'min_amount' || key === 'max_amount') {
      (newFilters as Record<string, unknown>)[key] = Number(value) || undefined;
    } else {
      (newFilters as Record<string, unknown>)[key] = value;
    }
    setFilters(newFilters);
    setPage(1);
    const params = new URLSearchParams();
    Object.entries(newFilters).forEach(([k, v]) => { if (v) params.set(k, String(v)); });
    setSearchParams(params);
  };
  const handleCreate = async () => {
    setSubmitting(true);
    try {
      await create_application(createForm);
      setToast({ message: 'Application created successfully', type: 'success' });
      setShowCreateModal(false);
      setCreateStep(1);
      setCreateForm({
        applicant_first_name: '', applicant_last_name: '', applicant_email: '', applicant_phone: '',
        applicant_dob: '', applicant_ssn: '', address_street: '', address_city: '', address_state: 'CA',
        address_zip: '', employer_name: '', job_title: '', employment_start_date: '', annual_income: 50000,
        requested_amount: 10000, loan_purpose: 'debt_consolidation', loan_term_months: 36
      });
      loadData(filters, page);
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };
  const handleEdit = async () => {
    if (!editingApp) return;
    setSubmitting(true);
    try {
      await update_application(editingApp.id, editForm);
      setToast({ message: 'Application updated successfully', type: 'success' });
      setShowEditModal(false);
      setEditingApp(null);
      loadData(filters, page);
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (app: ApplicationResponse) => {
    if (!window.confirm(`Delete application ${app.application_number}?`)) return;
    try {
      await delete_application(app.id);
      setToast({ message: 'Application deleted', type: 'success' });
      loadData(filters, page);
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    }
  };
  const openEdit = (app: ApplicationResponse) => {
    setEditingApp(app);
    setEditForm({
      applicant_phone: app.applicant_phone, address_street: app.address_street, address_city: app.address_city,
      address_state: app.address_state, address_zip: app.address_zip, employer_name: app.employer_name,
      job_title: app.job_title, annual_income: app.annual_income, requested_amount: app.requested_amount,
      loan_purpose: app.loan_purpose as LoanPurpose, loan_term_months: app.loan_term_months as LoanTerm
    });
    setShowEditModal(true);
  };
  const getStatusPill = (status: ApplicationStatus) => {
    const colors: Record<ApplicationStatus, string> = {
      draft: 'pill-gray', submitted: 'pill-blue', under_review: 'pill-yellow', approved: 'pill-green',
      declined: 'pill-red', offer_sent: 'pill-purple', offer_accepted: 'pill-teal', disbursed: 'pill-emerald'
    };
    return <span className={`pill ${colors[status]}`}>{status.replace('_', ' ')}</span>;
  };
  const getCreditScoreClass = (score: number | null) => {
    if (score === null) return '';
    if (score < 600) return 'low';
    if (score <= 700) return 'medium';
    return 'high';
  };
  const formatCurrency = (val: number) => `$${val.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
  const columns: Column<ApplicationResponse>[] = [
    { key: 'application_number', header: 'App #' },
    { key: 'applicant_first_name', header: 'Name', render: (_, row) => `${row.applicant_first_name} ${row.applicant_last_name}` },
    { key: 'applicant_email', header: 'Email' },
    { key: 'requested_amount', header: 'Amount', render: (v) => formatCurrency(v as number) },
    { key: 'loan_purpose', header: 'Purpose', render: (v) => String(v).replace('_', ' ') },
    { key: 'status', header: 'Status', render: (v) => getStatusPill(v as ApplicationStatus) },
    { key: 'credit_score', header: 'Credit', render: (v) => v ? <span className={`credit-score ${getCreditScoreClass(v as number)}`}>{v}</span> : '-' },
    { key: 'created_at', header: 'Created', render: (v) => new Date(v as string).toLocaleDateString() },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div style={{ display: 'flex', gap: '0.25rem' }}>
        <button className="btn btn-sm btn-primary" onClick={(e) => { e.stopPropagation(); navigate(`/applications/${row.id}`); }}>View</button>
        <button className="btn btn-icon btn-sm" onClick={(e) => { e.stopPropagation(); openEdit(row); }}>✏️</button>
        <button className="btn btn-icon btn-sm" onClick={(e) => { e.stopPropagation(); handleDelete(row); }}>🗑️</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Loan Applications</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ New Application</button>
      </div>
      <div className="card">
        <div className="filters">
          <div className="filter-group">
            <label className="filter-label">Status</label>
            <select className="filter-select" value={filters.status || 'all'} onChange={(e) => handleFilterChange('status', e.target.value)}>
              <option value="all">All Statuses</option>
              {APPLICATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
            </select>
          </div>
          <div className="filter-group">
            <label className="filter-label">Email</label>
            <input className="filter-input" type="text" placeholder="Search email..." value={filters.applicant_email || ''} onChange={(e) => handleFilterChange('applicant_email', e.target.value)} />
          </div>
          <div className="filter-group">
            <label className="filter-label">Min Amount</label>
            <input className="filter-input" type="number" placeholder="1000" value={filters.min_amount || ''} onChange={(e) => handleFilterChange('min_amount', e.target.value)} />
          </div>
          <div className="filter-group">
            <label className="filter-label">Max Amount</label>
            <input className="filter-input" type="number" placeholder="50000" value={filters.max_amount || ''} onChange={(e) => handleFilterChange('max_amount', e.target.value)} />
          </div>
        </div>
        {loading ? (
          <div className="loading"><div className="spinner"></div></div>
        ) : error ? (
          <p style={{ color: 'var(--danger)' }}>Error: {error}</p>
        ) : applications.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">📋</div>
            <div className="empty-state-title">No applications found</div>
            <p>Create your first loan application to get started.</p>
            <button className="btn btn-primary" style={{ marginTop: '1rem' }} onClick={() => setShowCreateModal(true)}>+ New Application</button>
          </div>
        ) : (
          <>
            <DataTable data={applications} columns={columns} />
            <div className="pagination">
              <div className="pagination-info">Showing {((page - 1) * pageSize) + 1}-{Math.min(page * pageSize, total)} of {total}</div>
              <div className="pagination-controls">
                <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Previous</button>
                <button className="btn btn-secondary btn-sm" disabled={page * pageSize >= total} onClick={() => setPage(p => p + 1)}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal modal-lg" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">New Loan Application</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="progress-bar"><div className="progress-fill" style={{ width: `${(createStep / 4) * 100}%` }}></div></div>
              <div className="step-indicator">
                {[1, 2, 3, 4].map(s => <div key={s} className={`step ${s < createStep ? 'completed' : ''} ${s === createStep ? 'active' : ''}`}></div>)}
              </div>
              {createStep === 1 && (
                <>
                  <h3 style={{ marginBottom: '1rem' }}>Step 1: Personal Information</h3>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">First Name <span className="required">*</span></label>
                      <input className="form-input" value={createForm.applicant_first_name} onChange={(e) => setCreateForm({ ...createForm, applicant_first_name: e.target.value })} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Last Name <span className="required">*</span></label>
                      <input className="form-input" value={createForm.applicant_last_name} onChange={(e) => setCreateForm({ ...createForm, applicant_last_name: e.target.value })} />
                    </div>
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Email <span className="required">*</span></label>
                      <input className="form-input" type="email" value={createForm.applicant_email} onChange={(e) => setCreateForm({ ...createForm, applicant_email: e.target.value })} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Phone <span className="required">*</span></label>
                      <input className="form-input" value={createForm.applicant_phone} onChange={(e) => setCreateForm({ ...createForm, applicant_phone: e.target.value })} />
                    </div>
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Date of Birth <span className="required">*</span></label>
                      <input className="form-input" type="date" value={createForm.applicant_dob} onChange={(e) => setCreateForm({ ...createForm, applicant_dob: e.target.value })} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">SSN <span className="required">*</span></label>
                      <input className="form-input" placeholder="XXX-XX-XXXX" value={createForm.applicant_ssn} onChange={(e) => setCreateForm({ ...createForm, applicant_ssn: e.target.value })} />
                    </div>
                  </div>
                </>
              )}
              {createStep === 2 && (
                <>
                  <h3 style={{ marginBottom: '1rem' }}>Step 2: Address</h3>
                  <div className="form-group">
                    <label className="form-label">Street Address <span className="required">*</span></label>
                    <input className="form-input" value={createForm.address_street} onChange={(e) => setCreateForm({ ...createForm, address_street: e.target.value })} />
                  </div>
                  <div className="form-row-3">
                    <div className="form-group">
                      <label className="form-label">City <span className="required">*</span></label>
                      <input className="form-input" value={createForm.address_city} onChange={(e) => setCreateForm({ ...createForm, address_city: e.target.value })} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">State <span className="required">*</span></label>
                      <select className="form-select" value={createForm.address_state} onChange={(e) => setCreateForm({ ...createForm, address_state: e.target.value })}>
                        {US_STATES.map(s => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">ZIP <span className="required">*</span></label>
                      <input className="form-input" value={createForm.address_zip} onChange={(e) => setCreateForm({ ...createForm, address_zip: e.target.value })} />
                    </div>
                  </div>
                </>
              )}
              {createStep === 3 && (
                <>
                  <h3 style={{ marginBottom: '1rem' }}>Step 3: Employment</h3>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Employer <span className="required">*</span></label>
                      <input className="form-input" value={createForm.employer_name} onChange={(e) => setCreateForm({ ...createForm, employer_name: e.target.value })} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Job Title <span className="required">*</span></label>
                      <input className="form-input" value={createForm.job_title} onChange={(e) => setCreateForm({ ...createForm, job_title: e.target.value })} />
                    </div>
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Start Date <span className="required">*</span></label>
                      <input className="form-input" type="date" value={createForm.employment_start_date} onChange={(e) => setCreateForm({ ...createForm, employment_start_date: e.target.value })} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Annual Income <span className="required">*</span></label>
                      <input className="form-input" type="number" value={createForm.annual_income} onChange={(e) => setCreateForm({ ...createForm, annual_income: Number(e.target.value) })} />
                    </div>
                  </div>
                </>
              )}
              {createStep === 4 && (
                <>
                  <h3 style={{ marginBottom: '1rem' }}>Step 4: Loan Details</h3>
                  <div className="form-group">
                    <label className="form-label">Requested Amount: {formatCurrency(createForm.requested_amount)}</label>
                    <input type="range" min="1000" max="50000" step="500" value={createForm.requested_amount} onChange={(e) => setCreateForm({ ...createForm, requested_amount: Number(e.target.value) })} style={{ width: '100%' }} />
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Purpose <span className="required">*</span></label>
                      <select className="form-select" value={createForm.loan_purpose} onChange={(e) => setCreateForm({ ...createForm, loan_purpose: e.target.value as LoanPurpose })}>
                        {LOAN_PURPOSE_OPTIONS.map(p => <option key={p} value={p}>{p.replace('_', ' ')}</option>)}
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Term (months) <span className="required">*</span></label>
                      <select className="form-select" value={createForm.loan_term_months} onChange={(e) => setCreateForm({ ...createForm, loan_term_months: Number(e.target.value) as LoanTerm })}>
                        {LOAN_TERM_OPTIONS.map(t => <option key={t} value={t}>{t} months</option>)}
                      </select>
                    </div>
                  </div>
                </>
              )}
            </div>
            <div className="modal-footer">
              {createStep > 1 && <button className="btn btn-secondary" onClick={() => setCreateStep(s => s - 1)}>Back</button>}
              {createStep < 4 ? (
                <button className="btn btn-primary" onClick={() => setCreateStep(s => s + 1)}>Next</button>
              ) : (
                <button className="btn btn-primary" onClick={handleCreate} disabled={submitting}>{submitting ? 'Submitting...' : 'Submit Application'}</button>
              )}
            </div>
          </div>
        </div>
      )}
      {showEditModal && editingApp && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Application</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Phone</label>
                <input className="form-input" value={editForm.applicant_phone || ''} onChange={(e) => setEditForm({ ...editForm, applicant_phone: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Annual Income</label>
                <input className="form-input" type="number" value={editForm.annual_income || ''} onChange={(e) => setEditForm({ ...editForm, annual_income: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Requested Amount</label>
                <input className="form-input" type="number" value={editForm.requested_amount || ''} onChange={(e) => setEditForm({ ...editForm, requested_amount: Number(e.target.value) })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Purpose</label>
                  <select className="form-select" value={editForm.loan_purpose || ''} onChange={(e) => setEditForm({ ...editForm, loan_purpose: e.target.value as LoanPurpose })}>
                    {LOAN_PURPOSE_OPTIONS.map(p => <option key={p} value={p}>{p.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Term</label>
                  <select className="form-select" value={editForm.loan_term_months || ''} onChange={(e) => setEditForm({ ...editForm, loan_term_months: Number(e.target.value) as LoanTerm })}>
                    {LOAN_TERM_OPTIONS.map(t => <option key={t} value={t}>{t} months</option>)}
                  </select>
                </div>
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