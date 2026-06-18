import { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { list_applications, create_application, update_application, delete_application } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { ApplicationResponse, ApplicationCreate, ApplicationUpdate, ApplicationListParams, ApplicationStatus, LoanPurpose, LoanTerm } from '../types';
import { APPLICATION_STATUS_OPTIONS, LOAN_PURPOSE_OPTIONS, LOAN_TERM_OPTIONS } from '../types';
const US_STATES = ['AL','AK','AZ','AR','CA','CO','CT','DE','FL','GA','HI','ID','IL','IN','IA','KS','KY','LA','ME','MD','MA','MI','MN','MS','MO','MT','NE','NV','NH','NJ','NM','NY','NC','ND','OH','OK','OR','PA','RI','SC','SD','TN','TX','UT','VT','VA','WA','WV','WI','WY'];
const initialForm: ApplicationCreate = {
  first_name: '', last_name: '', email: '', phone: '', date_of_birth: '', ssn: '',
  street_address: '', city: '', state: '', zip_code: '',
  employer_name: '', job_title: '', employment_start_date: '', annual_income: 0, monthly_debt_payments: 0,
  loan_amount: 10000, loan_purpose: 'debt_consolidation', loan_term_months: 36
};
export default function ApplicationsPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [applications, setApplications] = useState<ApplicationResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<ApplicationListParams>({});
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<ApplicationResponse | null>(null);
  const [form, setForm] = useState<ApplicationCreate>(initialForm);
  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (location.state?.openCreate) {
      setShowModal(true);
      window.history.replaceState({}, document.title);
    }
  }, [location.state]);
  useEffect(() => {
    loadData();
  }, [filters, page]);
  const loadData = async () => {
    setLoading(true);
    try {
      const res = await list_applications({ ...filters, page, page_size: 20 });
      setApplications(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) {
      showToast((e as Error).message, true);
    } finally {
      setLoading(false);
    }
  };
  const showToast = (msg: string, isError = false) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };
  const handleSearch = (val: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => {
      setFilters(f => ({ ...f, search: val || undefined }));
      setPage(1);
    }, 300));
  };
  const handleFilterChange = (key: keyof ApplicationListParams, val: string) => {
    setFilters(f => ({ ...f, [key]: val || undefined }));
    setPage(1);
  };
  const openCreate = () => {
    setEditItem(null);
    setForm(initialForm);
    setStep(1);
    setShowModal(true);
  };
  const openEdit = (item: ApplicationResponse) => {
    setEditItem(item);
    setForm({
      first_name: item.first_name, last_name: item.last_name, email: item.email, phone: item.phone,
      date_of_birth: item.date_of_birth, ssn: '',
      street_address: item.street_address, city: item.city, state: item.state, zip_code: item.zip_code,
      employer_name: item.employer_name, job_title: item.job_title, employment_start_date: item.employment_start_date,
      annual_income: item.annual_income, monthly_debt_payments: item.monthly_debt_payments,
      loan_amount: item.loan_amount, loan_purpose: item.loan_purpose, loan_term_months: item.loan_term_months as LoanTerm
    });
    setStep(1);
    setShowModal(true);
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this application?')) return;
    try {
      await delete_application(id);
      showToast('Application deleted');
      loadData();
    } catch (e) {
      showToast((e as Error).message, true);
    }
  };
  const handleSubmit = async () => {
    setSaving(true);
    try {
      if (editItem) {
        const updateData: ApplicationUpdate = {
          first_name: form.first_name, last_name: form.last_name, email: form.email, phone: form.phone,
          street_address: form.street_address, city: form.city, state: form.state, zip_code: form.zip_code,
          employer_name: form.employer_name, job_title: form.job_title,
          annual_income: form.annual_income, monthly_debt_payments: form.monthly_debt_payments,
          loan_amount: form.loan_amount, loan_purpose: form.loan_purpose, loan_term_months: form.loan_term_months
        };
        await update_application(editItem.id, updateData);
        showToast('Application updated');
      } else {
        await create_application(form);
        showToast('Application created');
      }
      setShowModal(false);
      loadData();
    } catch (e) {
      showToast((e as Error).message, true);
    } finally {
      setSaving(false);
    }
  };
  const getStatusPill = (status: ApplicationStatus) => {
    const styles: Record<ApplicationStatus, string> = {
      draft: 'pill-gray', submitted: 'pill-blue', under_review: 'pill-yellow', approved: 'pill-green',
      declined: 'pill-red', offer_sent: 'pill-purple', offer_accepted: 'pill-teal', disbursed: 'pill-emerald'
    };
    return <span className={`pill ${styles[status]}`}>{status.replace('_', ' ')}</span>;
  };
  const getPurposePill = (purpose: LoanPurpose) => {
    const styles: Record<LoanPurpose, string> = {
      debt_consolidation: 'pill-indigo', home_improvement: 'pill-cyan', major_purchase: 'pill-violet',
      medical: 'pill-pink', auto: 'pill-amber', other: 'pill-slate'
    };
    return <span className={`pill ${styles[purpose]}`}>{purpose.replace('_', ' ')}</span>;
  };
  const formatCurrency = (val: number) => '$' + val.toLocaleString('en-US', { minimumFractionDigits: 2 });
  const formatDate = (val: string) => new Date(val).toLocaleDateString('en-US');
  const columns: Column<ApplicationResponse>[] = [
    { key: 'application_number', header: 'App #' },
    { key: 'first_name', header: 'Applicant', render: (_, row) => `${row.first_name} ${row.last_name}` },
    { key: 'email', header: 'Email' },
    { key: 'loan_amount', header: 'Amount', render: v => formatCurrency(v as number) },
    { key: 'loan_purpose', header: 'Purpose', render: v => getPurposePill(v as LoanPurpose) },
    { key: 'status', header: 'Status', render: v => getStatusPill(v as ApplicationStatus) },
    { key: 'created_at', header: 'Created', render: v => formatDate(v as string) },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div style={{ display: 'flex', gap: '0.5rem' }}>
        <button className="btn btn-sm btn-secondary" onClick={() => navigate(`/applications/${row.id}`)}>View</button>
        {(row.status === 'draft' || row.status === 'submitted') && (
          <button className="btn-icon" onClick={() => openEdit(row)} title="Edit">✏️</button>
        )}
        {row.status === 'draft' && (
          <button className="btn-icon danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
        )}
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Loan Applications</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ New Application</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <span className="filter-label">Search</span>
          <input type="text" className="filter-input" placeholder="Name or App #" onChange={e => handleSearch(e.target.value)} />
        </div>
        <div className="filter-group">
          <span className="filter-label">Status</span>
          <select className="filter-select" onChange={e => handleFilterChange('status', e.target.value)} value={filters.status || ''}>
            <option value="">All</option>
            {APPLICATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <span className="filter-label">Min Amount</span>
          <input type="number" className="filter-input" placeholder="$1,000" onChange={e => handleFilterChange('min_amount', e.target.value)} />
        </div>
        <div className="filter-group">
          <span className="filter-label">Max Amount</span>
          <input type="number" className="filter-input" placeholder="$50,000" onChange={e => handleFilterChange('max_amount', e.target.value)} />
        </div>
      </div>
      <div className="card">
        <DataTable data={applications} columns={columns} loading={loading} emptyMessage="No applications found." />
        {totalPages > 1 && (
          <div className="pagination">
            <span className="pagination-info">Page {page} of {totalPages} ({total} total)</span>
            <div className="pagination-buttons">
              <button className="btn btn-sm btn-secondary" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Previous</button>
              <button className="btn btn-sm btn-secondary" disabled={page === totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
            </div>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Application' : 'New Application'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="progress-steps">
                {[1, 2, 3, 4].map(s => (
                  <div key={s} className={`progress-step ${s === step ? 'active' : s < step ? 'completed' : ''}`} />
                ))}
              </div>
              {step === 1 && (
                <>
                  <h3 style={{ marginBottom: '1rem', fontSize: '1rem' }}>Personal Information</h3>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">First Name <span className="required">*</span></label>
                      <input className="form-input" value={form.first_name} onChange={e => setForm(f => ({ ...f, first_name: e.target.value }))} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Last Name <span className="required">*</span></label>
                      <input className="form-input" value={form.last_name} onChange={e => setForm(f => ({ ...f, last_name: e.target.value }))} />
                    </div>
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Email <span className="required">*</span></label>
                      <input type="email" className="form-input" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Phone <span className="required">*</span></label>
                      <input className="form-input" value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} placeholder="(555) 123-4567" />
                    </div>
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Date of Birth <span className="required">*</span></label>
                      <input type="date" className="form-input" value={form.date_of_birth} onChange={e => setForm(f => ({ ...f, date_of_birth: e.target.value }))} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">SSN <span className="required">*</span></label>
                      <input className="form-input" value={form.ssn} onChange={e => setForm(f => ({ ...f, ssn: e.target.value }))} placeholder="XXX-XX-XXXX" />
                    </div>
                  </div>
                </>
              )}
              {step === 2 && (
                <>
                  <h3 style={{ marginBottom: '1rem', fontSize: '1rem' }}>Address</h3>
                  <div className="form-group">
                    <label className="form-label">Street Address <span className="required">*</span></label>
                    <input className="form-input" value={form.street_address} onChange={e => setForm(f => ({ ...f, street_address: e.target.value }))} />
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">City <span className="required">*</span></label>
                      <input className="form-input" value={form.city} onChange={e => setForm(f => ({ ...f, city: e.target.value }))} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">State <span className="required">*</span></label>
                      <select className="form-select" value={form.state} onChange={e => setForm(f => ({ ...f, state: e.target.value }))}>
                        <option value="">Select State</option>
                        {US_STATES.map(s => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </div>
                  </div>
                  <div className="form-group" style={{ maxWidth: '200px' }}>
                    <label className="form-label">ZIP Code <span className="required">*</span></label>
                    <input className="form-input" value={form.zip_code} onChange={e => setForm(f => ({ ...f, zip_code: e.target.value }))} />
                  </div>
                </>
              )}
              {step === 3 && (
                <>
                  <h3 style={{ marginBottom: '1rem', fontSize: '1rem' }}>Employment</h3>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Employer Name <span className="required">*</span></label>
                      <input className="form-input" value={form.employer_name} onChange={e => setForm(f => ({ ...f, employer_name: e.target.value }))} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Job Title <span className="required">*</span></label>
                      <input className="form-input" value={form.job_title} onChange={e => setForm(f => ({ ...f, job_title: e.target.value }))} />
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Employment Start Date <span className="required">*</span></label>
                    <input type="date" className="form-input" value={form.employment_start_date} onChange={e => setForm(f => ({ ...f, employment_start_date: e.target.value }))} style={{ maxWidth: '200px' }} />
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Annual Income <span className="required">*</span></label>
                      <input type="number" className="form-input" value={form.annual_income} onChange={e => setForm(f => ({ ...f, annual_income: Number(e.target.value) }))} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Monthly Debt Payments</label>
                      <input type="number" className="form-input" value={form.monthly_debt_payments} onChange={e => setForm(f => ({ ...f, monthly_debt_payments: Number(e.target.value) }))} />
                    </div>
                  </div>
                </>
              )}
              {step === 4 && (
                <>
                  <h3 style={{ marginBottom: '1rem', fontSize: '1rem' }}>Loan Details</h3>
                  <div className="form-group">
                    <label className="form-label">Loan Amount: {formatCurrency(form.loan_amount)} <span className="required">*</span></label>
                    <input type="range" min="1000" max="50000" step="500" value={form.loan_amount} onChange={e => setForm(f => ({ ...f, loan_amount: Number(e.target.value) }))} style={{ width: '100%' }} />
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--gray-500)' }}>
                      <span>$1,000</span><span>$50,000</span>
                    </div>
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Loan Purpose <span className="required">*</span></label>
                      <select className="form-select" value={form.loan_purpose} onChange={e => setForm(f => ({ ...f, loan_purpose: e.target.value as LoanPurpose }))}>
                        {LOAN_PURPOSE_OPTIONS.map(p => <option key={p} value={p}>{p.replace('_', ' ')}</option>)}
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Loan Term <span className="required">*</span></label>
                      <select className="form-select" value={form.loan_term_months} onChange={e => setForm(f => ({ ...f, loan_term_months: Number(e.target.value) as LoanTerm }))}>
                        {LOAN_TERM_OPTIONS.map(t => <option key={t} value={t}>{t} months</option>)}
                      </select>
                    </div>
                  </div>
                </>
              )}
            </div>
            <div className="modal-footer">
              {step > 1 && <button className="btn btn-secondary" onClick={() => setStep(s => s - 1)}>Back</button>}
              {step < 4 && <button className="btn btn-primary" onClick={() => setStep(s => s + 1)}>Next</button>}
              {step === 4 && <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>{saving ? 'Saving...' : editItem ? 'Update' : 'Submit'}</button>}
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}