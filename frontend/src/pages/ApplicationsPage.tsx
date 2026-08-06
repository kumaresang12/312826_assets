import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_applications, create_application, update_application, delete_application } from '../api-client';
import type { ApplicationResponse, ApplicationListParams, ApplicationCreate, ApplicationUpdate, ApplicationStatus, RiskTier, EmploymentStatus, LoanPurpose, LoanTerm } from '../types';
import { APPLICATION_STATUS_OPTIONS, RISK_TIER_OPTIONS, EMPLOYMENT_STATUS_OPTIONS, LOAN_PURPOSE_OPTIONS, LOAN_TERM_OPTIONS } from '../types';
const US_STATES = ['AL','AK','AZ','AR','CA','CO','CT','DE','FL','GA','HI','ID','IL','IN','IA','KS','KY','LA','ME','MD','MA','MI','MN','MS','MO','MT','NE','NV','NH','NJ','NM','NY','NC','ND','OH','OK','OR','PA','RI','SC','SD','TN','TX','UT','VT','VA','WA','WV','WI','WY'];
const formatCurrency = (amount: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
const formatDate = (dateStr: string) => {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays} days ago`;
  return date.toLocaleDateString();
};
const getStatusPill = (status: ApplicationStatus) => {
  const colors: Record<ApplicationStatus, string> = { draft: 'pill-gray', submitted: 'pill-blue', under_review: 'pill-yellow', approved: 'pill-green', rejected: 'pill-red', info_requested: 'pill-orange' };
  return <span className={`pill ${colors[status]}`}>{status.replace('_', ' ')}</span>;
};
const getRiskPill = (tier: RiskTier | null) => {
  if (!tier) return '-';
  const colors: Record<RiskTier, string> = { auto_approve: 'pill-green', single_review: 'pill-yellow', dual_approval: 'pill-orange', auto_reject: 'pill-red' };
  return <span className={`pill ${colors[tier]}`}>{tier.replace('_', ' ')}</span>;
};
export default function ApplicationsPage() {
  const navigate = useNavigate();
  const [applications, setApplications] = useState<ApplicationResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<ApplicationListParams>({ page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<ApplicationResponse | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [saving, setSaving] = useState(false);
  const initialForm: ApplicationCreate = {
    applicant_first_name: '', applicant_last_name: '', applicant_email: '', applicant_phone: '',
    applicant_ssn: '', applicant_dob: '', applicant_address: '', applicant_city: '',
    applicant_state: '', applicant_zip: '', employment_status: 'employed', employer_name: '',
    annual_income: 0, monthly_expenses: 0, loan_amount: 5000, loan_purpose: 'debt_consolidation',
    loan_term_months: 36, fcra_consent: false, tila_acknowledged: false
  };
  const [form, setForm] = useState<ApplicationCreate>(initialForm);
  useEffect(() => {
    loadData();
  }, [filters]);
  const loadData = async () => {
    setLoading(true);
    try {
      const res = await list_applications(filters);
      setApplications(res.items);
      setTotal(res.total);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const handleCreate = async () => {
    setSaving(true);
    try {
      const created = await create_application(form);
      showToast('Application created successfully', 'success');
      setShowModal(false);
      setForm(initialForm);
      navigate(`/applications/${created.id}`);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  const handleUpdate = async () => {
    if (!editItem) return;
    setSaving(true);
    try {
      const updateData: ApplicationUpdate = {
        applicant_phone: form.applicant_phone,
        applicant_address: form.applicant_address,
        applicant_city: form.applicant_city,
        applicant_state: form.applicant_state,
        applicant_zip: form.applicant_zip,
        employment_status: form.employment_status,
        employer_name: form.employer_name,
        annual_income: form.annual_income,
        monthly_expenses: form.monthly_expenses,
        loan_amount: form.loan_amount,
        loan_purpose: form.loan_purpose,
        loan_term_months: form.loan_term_months,
        fcra_consent: form.fcra_consent,
        tila_acknowledged: form.tila_acknowledged
      };
      await update_application(editItem.id, updateData);
      showToast('Application updated successfully', 'success');
      setEditItem(null);
      setShowModal(false);
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (app: ApplicationResponse) => {
    if (!window.confirm(`Delete application ${app.application_number}?`)) return;
    try {
      await delete_application(app.id);
      showToast('Application deleted', 'success');
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const openEdit = (app: ApplicationResponse) => {
    setEditItem(app);
    setForm({
      applicant_first_name: app.applicant_first_name,
      applicant_last_name: app.applicant_last_name,
      applicant_email: app.applicant_email,
      applicant_phone: app.applicant_phone,
      applicant_ssn: '',
      applicant_dob: app.applicant_dob,
      applicant_address: app.applicant_address,
      applicant_city: app.applicant_city,
      applicant_state: app.applicant_state,
      applicant_zip: app.applicant_zip,
      employment_status: app.employment_status,
      employer_name: app.employer_name || '',
      annual_income: app.annual_income,
      monthly_expenses: app.monthly_expenses || 0,
      loan_amount: app.loan_amount,
      loan_purpose: app.loan_purpose,
      loan_term_months: app.loan_term_months as LoanTerm,
      fcra_consent: app.fcra_consent,
      tila_acknowledged: app.tila_acknowledged
    });
    setShowModal(true);
  };
  const columns: Column<ApplicationResponse>[] = [
    { key: 'application_number', header: 'App #' },
    { key: 'applicant_first_name', header: 'Applicant', render: (_, row) => `${row.applicant_first_name} ${row.applicant_last_name}` },
    { key: 'applicant_email', header: 'Email' },
    { key: 'loan_amount', header: 'Amount', render: (v) => formatCurrency(v as number) },
    { key: 'loan_purpose', header: 'Purpose', render: (v) => <span style={{ textTransform: 'capitalize' }}>{String(v).replace('_', ' ')}</span> },
    { key: 'status', header: 'Status', render: (v) => getStatusPill(v as ApplicationStatus) },
    { key: 'risk_tier', header: 'Risk Tier', render: (v) => getRiskPill(v as RiskTier | null) },
    { key: 'created_at', header: 'Created', render: (v) => formatDate(v as string) },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell" onClick={e => e.stopPropagation()}>
        <button className="icon-btn" onClick={() => navigate(`/applications/${row.id}`)} title="View">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
        </button>
        {row.status === 'draft' && (
          <>
            <button className="icon-btn" onClick={() => openEdit(row)} title="Edit">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
            </button>
            <button className="icon-btn danger" onClick={() => handleDelete(row)} title="Delete">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
            </button>
          </>
        )}
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Loan Applications</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-secondary" onClick={loadData}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>
            Refresh
          </button>
          <button className="btn btn-primary" onClick={() => { setEditItem(null); setForm(initialForm); setShowModal(true); }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
            New Application
          </button>
        </div>
      </div>
      <div className="card" style={{ marginBottom: '1rem' }}>
        <div className="filters-bar">
          <div className="filter-group">
            <label className="filter-label">Status</label>
            <select value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value as ApplicationStatus || undefined, page: 1 })}>
              <option value="">All Statuses</option>
              {APPLICATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
            </select>
          </div>
          <div className="filter-group">
            <label className="filter-label">Risk Tier</label>
            <select value={filters.risk_tier || ''} onChange={e => setFilters({ ...filters, risk_tier: e.target.value as RiskTier || undefined, page: 1 })}>
              <option value="">All Tiers</option>
              {RISK_TIER_OPTIONS.map(r => <option key={r} value={r}>{r.replace('_', ' ')}</option>)}
            </select>
          </div>
          <div className="filter-group">
            <label className="filter-label">Email</label>
            <input type="text" placeholder="Search email..." value={filters.applicant_email || ''} onChange={e => setFilters({ ...filters, applicant_email: e.target.value || undefined, page: 1 })} />
          </div>
          <div className="filter-group">
            <label className="filter-label">Min Amount</label>
            <input type="number" placeholder="Min" value={filters.min_amount || ''} onChange={e => setFilters({ ...filters, min_amount: e.target.value ? Number(e.target.value) : undefined, page: 1 })} />
          </div>
          <div className="filter-group">
            <label className="filter-label">Max Amount</label>
            <input type="number" placeholder="Max" value={filters.max_amount || ''} onChange={e => setFilters({ ...filters, max_amount: e.target.value ? Number(e.target.value) : undefined, page: 1 })} />
          </div>
        </div>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading"><div className="spinner"></div>Loading applications...</div>
        ) : (
          <>
            <DataTable data={applications} columns={columns} emptyMessage="No applications found" />
            <div className="pagination">
              <div className="pagination-info">Showing {applications.length} of {total} applications</div>
              <div className="pagination-buttons">
                <button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Previous</button>
                <button className="btn btn-secondary btn-sm" disabled={applications.length < (filters.page_size || 20)} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
              </div>
            </div>
          </>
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
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">First Name</label>
                  <input className="form-input" value={form.applicant_first_name} onChange={e => setForm({ ...form, applicant_first_name: e.target.value })} disabled={!!editItem} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Last Name</label>
                  <input className="form-input" value={form.applicant_last_name} onChange={e => setForm({ ...form, applicant_last_name: e.target.value })} disabled={!!editItem} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Email</label>
                  <input type="email" className="form-input" value={form.applicant_email} onChange={e => setForm({ ...form, applicant_email: e.target.value })} disabled={!!editItem} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Phone</label>
                  <input className="form-input" value={form.applicant_phone} onChange={e => setForm({ ...form, applicant_phone: e.target.value })} />
                </div>
              </div>
              {!editItem && (
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label required">SSN</label>
                    <input className="form-input" placeholder="XXX-XX-XXXX" value={form.applicant_ssn} onChange={e => setForm({ ...form, applicant_ssn: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Date of Birth</label>
                    <input type="date" className="form-input" value={form.applicant_dob} onChange={e => setForm({ ...form, applicant_dob: e.target.value })} />
                  </div>
                </div>
              )}
              <div className="form-group">
                <label className="form-label required">Address</label>
                <input className="form-input" value={form.applicant_address} onChange={e => setForm({ ...form, applicant_address: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">City</label>
                  <input className="form-input" value={form.applicant_city} onChange={e => setForm({ ...form, applicant_city: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label required">State</label>
                  <select className="form-input" value={form.applicant_state} onChange={e => setForm({ ...form, applicant_state: e.target.value })}>
                    <option value="">Select State</option>
                    {US_STATES.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">ZIP</label>
                  <input className="form-input" value={form.applicant_zip} onChange={e => setForm({ ...form, applicant_zip: e.target.value })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Employment Status</label>
                  <select className="form-input" value={form.employment_status} onChange={e => setForm({ ...form, employment_status: e.target.value as EmploymentStatus })}>
                    {EMPLOYMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Employer Name</label>
                  <input className="form-input" value={form.employer_name || ''} onChange={e => setForm({ ...form, employer_name: e.target.value })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Annual Income</label>
                  <input type="number" className="form-input" value={form.annual_income} onChange={e => setForm({ ...form, annual_income: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Monthly Expenses</label>
                  <input type="number" className="form-input" value={form.monthly_expenses || ''} onChange={e => setForm({ ...form, monthly_expenses: e.target.value ? Number(e.target.value) : undefined })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Loan Amount</label>
                  <input type="number" className="form-input" min="1000" max="100000" value={form.loan_amount} onChange={e => setForm({ ...form, loan_amount: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Loan Purpose</label>
                  <select className="form-input" value={form.loan_purpose} onChange={e => setForm({ ...form, loan_purpose: e.target.value as LoanPurpose })}>
                    {LOAN_PURPOSE_OPTIONS.map(p => <option key={p} value={p}>{p.replace('_', ' ')}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label required">Loan Term (months)</label>
                <select className="form-input" value={form.loan_term_months} onChange={e => setForm({ ...form, loan_term_months: Number(e.target.value) as LoanTerm })}>
                  {LOAN_TERM_OPTIONS.map(t => <option key={t} value={t}>{t} months</option>)}
                </select>
              </div>
              <div className="form-group form-checkbox">
                <input type="checkbox" id="fcra" checked={form.fcra_consent} onChange={e => setForm({ ...form, fcra_consent: e.target.checked })} />
                <label htmlFor="fcra">I consent to FCRA credit check</label>
              </div>
              <div className="form-group form-checkbox">
                <input type="checkbox" id="tila" checked={form.tila_acknowledged} onChange={e => setForm({ ...form, tila_acknowledged: e.target.checked })} />
                <label htmlFor="tila">I acknowledge TILA disclosures</label>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={editItem ? handleUpdate : handleCreate} disabled={saving}>
                {saving ? 'Saving...' : editItem ? 'Update' : 'Create Application'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}