import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_applications, create_application, delete_application } from '../api-client';
import type { ApplicationResponse, ApplicationCreate, ApplicationListParams, ApplicationStatus, LoanPurpose, LoanTerm } from '../types';
import { APPLICATION_STATUS_OPTIONS, LOAN_PURPOSE_OPTIONS, LOAN_TERM_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
const formatCurrency = (v: number) => `$${v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const formatDate = (d: string) => new Date(d).toLocaleDateString('en-US');
const formatPurpose = (p: string) => p.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
export default function ApplicationsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [data, setData] = useState<ApplicationResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<ApplicationListParams>({
    status: (searchParams.get('status') as ApplicationStatus) || undefined,
    search: '', page: 1, page_size: 20
  });
  const [showModal, setShowModal] = useState(false);
  const [step, setStep] = useState(1);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [form, setForm] = useState<ApplicationCreate>({
    first_name: '', last_name: '', email: '', phone: '', date_of_birth: '', ssn_last_four: '',
    street_address: '', city: '', state: '', zip_code: '',
    employer_name: '', job_title: '', employment_start_date: null, annual_income: 0,
    loan_amount: 5000, loan_purpose: 'debt_consolidation', loan_term_months: 36
  });
  const loadData = async (f: ApplicationListParams) => {
    setLoading(true);
    try {
      const res = await list_applications(f);
      setData(res.items);
      setTotal(res.total);
    } catch (e) { setToast({ type: 'error', message: (e as Error).message }); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(filters); }, [filters.status, filters.page, filters.page_size]);
  useEffect(() => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => loadData(filters), 300);
    setDebounce(t);
    return () => clearTimeout(t);
  }, [filters.search]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this application?')) return;
    try {
      await delete_application(id);
      setToast({ type: 'success', message: 'Application deleted' });
      loadData(filters);
    } catch (e) { setToast({ type: 'error', message: (e as Error).message }); }
  };
  const handleCreate = async () => {
    setSubmitting(true);
    try {
      await create_application(form);
      setShowModal(false);
      setStep(1);
      setForm({ first_name: '', last_name: '', email: '', phone: '', date_of_birth: '', ssn_last_four: '', street_address: '', city: '', state: '', zip_code: '', employer_name: '', job_title: '', employment_start_date: null, annual_income: 0, loan_amount: 5000, loan_purpose: 'debt_consolidation', loan_term_months: 36 });
      setToast({ type: 'success', message: 'Application created!' });
      loadData(filters);
    } catch (e) { setToast({ type: 'error', message: (e as Error).message }); }
    finally { setSubmitting(false); }
  };
  const columns: Column<ApplicationResponse>[] = [
    { key: 'application_number', header: 'App #' },
    { key: 'first_name', header: 'Applicant', render: (_, r) => `${r.first_name} ${r.last_name}` },
    { key: 'email', header: 'Email' },
    { key: 'loan_amount', header: 'Amount', render: v => formatCurrency(v as number) },
    { key: 'loan_purpose', header: 'Purpose', render: v => formatPurpose(v as string) },
    { key: 'status', header: 'Status', render: v => <span className={`status-pill status-${v}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'created_at', header: 'Created', render: v => formatDate(v as string) },
  ];
  const totalPages = Math.ceil(total / (filters.page_size || 20));
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Applications</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ New Application</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label>Search</label>
          <input className="input" placeholder="Name or App #" value={filters.search ?? ''} onChange={e => setFilters({ ...filters, search: e.target.value, page: 1 })} />
        </div>
        <div className="filter-group">
          <label>Status</label>
          <select className="select" value={filters.status ?? ''} onChange={e => setFilters({ ...filters, status: (e.target.value as ApplicationStatus) || undefined, page: 1 })}>
            <option value="">All</option>
            {APPLICATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading"><div className="spinner"></div>Loading...</div>
        ) : (
          <>
            <DataTable
              columns={columns}
              data={data}
              onRowClick={r => navigate(`/applications/${r.id}`)}
              actions={r => (
                <button className="btn btn-sm btn-danger btn-icon" onClick={() => handleDelete(r.id)} title="Delete">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                </button>
              )}
              emptyMessage="No applications found"
            />
            <div className="pagination">
              <div className="pagination-info">Showing {data.length} of {total}</div>
              <div className="pagination-buttons">
                <button className="btn btn-sm btn-secondary" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Prev</button>
                <span style={{ padding: '0 1rem', lineHeight: '32px' }}>Page {filters.page} of {totalPages}</span>
                <button className="btn btn-sm btn-secondary" disabled={filters.page === totalPages || totalPages === 0} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">New Loan Application</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="step-indicator">
                {[1, 2, 3, 4].map(s => <div key={s} className={`step ${step === s ? 'active' : step > s ? 'completed' : ''}`}>{s}</div>)}
              </div>
              {step === 1 && (
                <>
                  <h4 style={{ marginBottom: '1rem' }}>Personal Information</h4>
                  <div className="form-row">
                    <div className="form-group"><label className="required">First Name</label><input className="input" value={form.first_name} onChange={e => setForm({ ...form, first_name: e.target.value })} /></div>
                    <div className="form-group"><label className="required">Last Name</label><input className="input" value={form.last_name} onChange={e => setForm({ ...form, last_name: e.target.value })} /></div>
                  </div>
                  <div className="form-row">
                    <div className="form-group"><label className="required">Email</label><input className="input" type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} /></div>
                    <div className="form-group"><label className="required">Phone</label><input className="input" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} /></div>
                  </div>
                  <div className="form-row">
                    <div className="form-group"><label className="required">Date of Birth</label><input className="input" type="date" value={form.date_of_birth} onChange={e => setForm({ ...form, date_of_birth: e.target.value })} /></div>
                    <div className="form-group"><label className="required">SSN (last 4)</label><input className="input" maxLength={4} value={form.ssn_last_four} onChange={e => setForm({ ...form, ssn_last_four: e.target.value.replace(/\D/g, '').slice(0, 4) })} /></div>
                  </div>
                </>
              )}
              {step === 2 && (
                <>
                  <h4 style={{ marginBottom: '1rem' }}>Address</h4>
                  <div className="form-group"><label className="required">Street Address</label><input className="input" value={form.street_address} onChange={e => setForm({ ...form, street_address: e.target.value })} /></div>
                  <div className="form-row">
                    <div className="form-group"><label className="required">City</label><input className="input" value={form.city} onChange={e => setForm({ ...form, city: e.target.value })} /></div>
                    <div className="form-group"><label className="required">State</label><input className="input" maxLength={2} value={form.state} onChange={e => setForm({ ...form, state: e.target.value.toUpperCase().slice(0, 2) })} /></div>
                  </div>
                  <div className="form-group"><label className="required">ZIP Code</label><input className="input" value={form.zip_code} onChange={e => setForm({ ...form, zip_code: e.target.value })} /></div>
                </>
              )}
              {step === 3 && (
                <>
                  <h4 style={{ marginBottom: '1rem' }}>Employment</h4>
                  <div className="form-row">
                    <div className="form-group"><label className="required">Employer Name</label><input className="input" value={form.employer_name} onChange={e => setForm({ ...form, employer_name: e.target.value })} /></div>
                    <div className="form-group"><label className="required">Job Title</label><input className="input" value={form.job_title} onChange={e => setForm({ ...form, job_title: e.target.value })} /></div>
                  </div>
                  <div className="form-row">
                    <div className="form-group"><label>Employment Start Date</label><input className="input" type="date" value={form.employment_start_date ?? ''} onChange={e => setForm({ ...form, employment_start_date: e.target.value || null })} /></div>
                    <div className="form-group"><label className="required">Annual Income</label><input className="input" type="number" min={0} value={form.annual_income} onChange={e => setForm({ ...form, annual_income: Number(e.target.value) })} /></div>
                  </div>
                </>
              )}
              {step === 4 && (
                <>
                  <h4 style={{ marginBottom: '1rem' }}>Loan Details</h4>
                  <div className="form-group">
                    <label className="required">Loan Amount (${form.loan_amount.toLocaleString()})</label>
                    <input className="input" type="range" min={1000} max={50000} step={500} value={form.loan_amount} onChange={e => setForm({ ...form, loan_amount: Number(e.target.value) })} />
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="required">Purpose</label>
                      <select className="select" value={form.loan_purpose} onChange={e => setForm({ ...form, loan_purpose: e.target.value as LoanPurpose })}>
                        {LOAN_PURPOSE_OPTIONS.map(p => <option key={p} value={p}>{formatPurpose(p)}</option>)}
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="required">Term</label>
                      <select className="select" value={form.loan_term_months} onChange={e => setForm({ ...form, loan_term_months: Number(e.target.value) as LoanTerm })}>
                        {LOAN_TERM_OPTIONS.map(t => <option key={t} value={t}>{t} months</option>)}
                      </select>
                    </div>
                  </div>
                </>
              )}
            </div>
            <div className="modal-footer">
              {step > 1 && <button className="btn btn-secondary" onClick={() => setStep(step - 1)}>Back</button>}
              {step < 4 ? (
                <button className="btn btn-primary" onClick={() => setStep(step + 1)}>Next</button>
              ) : (
                <button className="btn btn-primary" onClick={handleCreate} disabled={submitting}>{submitting ? 'Submitting...' : 'Submit Application'}</button>
              )}
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}