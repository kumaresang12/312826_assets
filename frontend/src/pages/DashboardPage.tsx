import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats, list_applications, create_application } from '../api-client';
import type { DashboardStats, ApplicationResponse, ApplicationCreate, LoanPurpose, LoanTerm } from '../types';
import { LOAN_PURPOSE_OPTIONS, LOAN_TERM_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
const formatCurrency = (v: number) => `$${v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const formatDate = (d: string) => new Date(d).toLocaleDateString('en-US');
const formatPurpose = (p: string) => p.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [recent, setRecent] = useState<ApplicationResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [step, setStep] = useState(1);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState<ApplicationCreate>({
    first_name: '', last_name: '', email: '', phone: '', date_of_birth: '', ssn_last_four: '',
    street_address: '', city: '', state: '', zip_code: '',
    employer_name: '', job_title: '', employment_start_date: null, annual_income: 0,
    loan_amount: 5000, loan_purpose: 'debt_consolidation', loan_term_months: 36
  });
  useEffect(() => {
    const load = async () => {
      try {
        const [s, r] = await Promise.all([
          get_dashboard_stats(),
          list_applications({ page_size: 5, sort_by: 'created_at', order: 'desc' })
        ]);
        setStats(s);
        setRecent(r.items);
      } catch (e) { setError((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, []);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const columns: Column<ApplicationResponse>[] = [
    { key: 'application_number', header: 'App #' },
    { key: 'first_name', header: 'Applicant', render: (_, r) => `${r.first_name} ${r.last_name}` },
    { key: 'loan_amount', header: 'Amount', render: v => formatCurrency(v as number) },
    { key: 'loan_purpose', header: 'Purpose', render: v => formatPurpose(v as string) },
    { key: 'status', header: 'Status', render: v => <span className={`status-pill status-${v}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'created_at', header: 'Date', render: v => formatDate(v as string) },
  ];
  const handleCreate = async () => {
    setSubmitting(true);
    try {
      await create_application(form);
      setShowModal(false);
      setStep(1);
      setForm({ first_name: '', last_name: '', email: '', phone: '', date_of_birth: '', ssn_last_four: '', street_address: '', city: '', state: '', zip_code: '', employer_name: '', job_title: '', employment_start_date: null, annual_income: 0, loan_amount: 5000, loan_purpose: 'debt_consolidation', loan_term_months: 36 });
      setToast({ type: 'success', message: 'Application created successfully!' });
      const r = await list_applications({ page_size: 5, sort_by: 'created_at', order: 'desc' });
      setRecent(r.items);
      const s = await get_dashboard_stats();
      setStats(s);
    } catch (e) { setToast({ type: 'error', message: (e as Error).message }); }
    finally { setSubmitting(false); }
  };
  if (loading) return <div className="loading"><div className="spinner"></div>Loading...</div>;
  if (error) return <div className="empty-state"><p style={{ color: 'var(--danger)' }}>{error}</p></div>;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ New Application</button>
      </div>
      <div className="stats-grid">
        <div className="stat-card primary" onClick={() => navigate('/applications')}>
          <div className="stat-label">Total Applications</div>
          <div className="stat-value">{stats?.total_applications ?? 0}</div>
        </div>
        <div className="stat-card warning" onClick={() => navigate('/applications?status=under_review')}>
          <div className="stat-label">Pending Review</div>
          <div className="stat-value">{stats?.pending_review ?? 0}</div>
        </div>
        <div className="stat-card success" onClick={() => navigate('/applications?status=approved')}>
          <div className="stat-label">Approved This Month</div>
          <div className="stat-value">{stats?.approved_this_month ?? 0}</div>
        </div>
        <div className="stat-card info" onClick={() => navigate('/applications?status=declined')}>
          <div className="stat-label">Declined This Month</div>
          <div className="stat-value">{stats?.declined_this_month ?? 0}</div>
        </div>
      </div>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Approval Rate</div>
          <div className="stat-value">{((stats?.approval_rate ?? 0) * 100).toFixed(1)}%</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Disbursed</div>
          <div className="stat-value">{formatCurrency(stats?.total_disbursed_amount ?? 0)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Avg Loan Amount</div>
          <div className="stat-value">{formatCurrency(stats?.average_loan_amount ?? 0)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Avg Processing Days</div>
          <div className="stat-value">{(stats?.average_processing_days ?? 0).toFixed(1)}</div>
        </div>
      </div>
      <div className="card">
        <div className="card-header"><h2 style={{ fontSize: '1rem', fontWeight: 600 }}>Recent Applications</h2></div>
        <DataTable columns={columns} data={recent} onRowClick={r => navigate(`/applications/${r.id}`)} emptyMessage="No recent applications" />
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