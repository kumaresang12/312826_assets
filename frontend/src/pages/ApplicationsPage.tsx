import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_applications, create_application } from '../api-client';
import type { LoanApplicationResponse, LoanApplicationCreate, LoanApplicationListParams, ApplicationStatus, Channel, LoanPurpose, EmploymentType } from '../types';
import { APPLICATION_STATUS_OPTIONS, CHANNEL_OPTIONS, LOAN_PURPOSE_OPTIONS, EMPLOYMENT_TYPE_OPTIONS } from '../types';
const formatCurrency = (n: number) => '₹' + n.toLocaleString('en-IN', { maximumFractionDigits: 0 });
const formatDate = (d: string) => new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
const getStatusPill = (status: ApplicationStatus) => {
  const colors: Record<ApplicationStatus, string> = {
    draft: 'pill-gray', submitted: 'pill-blue', under_review: 'pill-yellow',
    approved: 'pill-green', rejected: 'pill-red', disbursed: 'pill-purple', closed: 'pill-gray'
  };
  return <span className={`pill ${colors[status]}`}>{status.replace('_', ' ')}</span>;
};
export default function ApplicationsPage() {
  const navigate = useNavigate();
  const [data, setData] = useState<LoanApplicationResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<LoanApplicationListParams>({});
  const [showModal, setShowModal] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState<LoanApplicationCreate>({
    applicant_name: '', pan_number: '', aadhaar_number: '', mobile_number: '',
    email: '', date_of_birth: '', employment_type: 'salaried',
    monthly_income: 0, requested_amount: 100000, tenure_months: 12,
    loan_purpose: 'other', channel: 'web'
  });
  const loadData = async () => {
    setLoading(true);
    try {
      const res = await list_applications({ ...filters, page, page_size: 20 });
      setData(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) {
      setToast({ type: 'error', message: (e as Error).message });
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(); }, [filters, page]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 4000); return () => clearTimeout(t); } }, [toast]);
  const handleCreate = async () => {
    setSubmitting(true);
    try {
      await create_application(form);
      setToast({ type: 'success', message: 'Application created successfully' });
      setShowModal(false);
      setForm({
        applicant_name: '', pan_number: '', aadhaar_number: '', mobile_number: '',
        email: '', date_of_birth: '', employment_type: 'salaried',
        monthly_income: 0, requested_amount: 100000, tenure_months: 12,
        loan_purpose: 'other', channel: 'web'
      });
      loadData();
    } catch (e) {
      setToast({ type: 'error', message: (e as Error).message });
    } finally {
      setSubmitting(false);
    }
  };
  const columns: Column<LoanApplicationResponse>[] = [
    { key: 'application_number', header: 'App #' },
    { key: 'applicant_name', header: 'Applicant' },
    { key: 'requested_amount', header: 'Amount', render: v => <span className="amount">{formatCurrency(v as number)}</span> },
    { key: 'tenure_months', header: 'Tenure', render: v => `${v} mo` },
    { key: 'loan_purpose', header: 'Purpose', render: v => <span className="pill pill-blue">{String(v).replace('_', ' ')}</span> },
    { key: 'channel', header: 'Channel', render: v => String(v).toUpperCase() },
    { key: 'status', header: 'Status', render: v => getStatusPill(v as ApplicationStatus) },
    { key: 'created_at', header: 'Created', render: v => formatDate(v as string) },
  ];
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Loan Applications</h1>
          <p className="page-subtitle">{total.toLocaleString()} applications</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ New Application</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="select" value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value as ApplicationStatus || undefined })}>
            <option value="">All</option>
            {APPLICATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Channel</label>
          <select className="select" value={filters.channel || ''} onChange={e => setFilters({ ...filters, channel: e.target.value as Channel || undefined })}>
            <option value="">All</option>
            {CHANNEL_OPTIONS.map(c => <option key={c} value={c}>{c.toUpperCase()}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Applicant Name</label>
          <input className="input" placeholder="Search..." value={filters.applicant_name || ''} onChange={e => setFilters({ ...filters, applicant_name: e.target.value || undefined })} />
        </div>
        <div className="filter-group">
          <label className="filter-label">From Date</label>
          <input type="date" className="input" value={filters.date_from || ''} onChange={e => setFilters({ ...filters, date_from: e.target.value || undefined })} />
        </div>
        <div className="filter-group">
          <label className="filter-label">To Date</label>
          <input type="date" className="input" value={filters.date_to || ''} onChange={e => setFilters({ ...filters, date_to: e.target.value || undefined })} />
        </div>
        <div className="filter-group" style={{ alignSelf: 'flex-end' }}>
          <button className="btn btn-secondary" onClick={() => { setFilters({}); setPage(1); }}>Reset</button>
        </div>
      </div>
      <DataTable data={data} columns={columns} loading={loading} onRowClick={row => navigate(`/applications/${row.id}`)} emptyMessage="No applications found" />
      {totalPages > 1 && (
        <div className="pagination">
          <span className="pagination-info">Page {page} of {totalPages}</span>
          <div className="pagination-controls">
            <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Previous</button>
            <button className="btn btn-secondary btn-sm" disabled={page === totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
          </div>
        </div>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">New Loan Application</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Applicant Name <span className="required">*</span></label>
                  <input className="input" value={form.applicant_name} onChange={e => setForm({ ...form, applicant_name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">PAN Number <span className="required">*</span></label>
                  <input className="input" value={form.pan_number} placeholder="ABCDE1234F" onChange={e => setForm({ ...form, pan_number: e.target.value.toUpperCase() })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Aadhaar Number <span className="required">*</span></label>
                  <input className="input" value={form.aadhaar_number} placeholder="123456789012" onChange={e => setForm({ ...form, aadhaar_number: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Mobile Number <span className="required">*</span></label>
                  <input className="input" value={form.mobile_number} placeholder="9876543210" onChange={e => setForm({ ...form, mobile_number: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Email <span className="required">*</span></label>
                  <input type="email" className="input" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Date of Birth <span className="required">*</span></label>
                  <input type="date" className="input" value={form.date_of_birth} onChange={e => setForm({ ...form, date_of_birth: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Employment Type <span className="required">*</span></label>
                  <select className="select" value={form.employment_type} onChange={e => setForm({ ...form, employment_type: e.target.value as EmploymentType })}>
                    {EMPLOYMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Monthly Income <span className="required">*</span></label>
                  <input type="number" className="input" value={form.monthly_income} onChange={e => setForm({ ...form, monthly_income: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Requested Amount <span className="required">*</span></label>
                  <input type="number" className="input" value={form.requested_amount} min={10000} max={5000000} onChange={e => setForm({ ...form, requested_amount: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Tenure (Months) <span className="required">*</span></label>
                  <select className="select" value={form.tenure_months} onChange={e => setForm({ ...form, tenure_months: Number(e.target.value) })}>
                    {[6, 12, 18, 24, 36, 48, 60, 72, 84].map(m => <option key={m} value={m}>{m} months</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Loan Purpose <span className="required">*</span></label>
                  <select className="select" value={form.loan_purpose} onChange={e => setForm({ ...form, loan_purpose: e.target.value as LoanPurpose })}>
                    {LOAN_PURPOSE_OPTIONS.map(p => <option key={p} value={p}>{p.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Channel <span className="required">*</span></label>
                  <select className="select" value={form.channel} onChange={e => setForm({ ...form, channel: e.target.value as Channel })}>
                    {CHANNEL_OPTIONS.map(c => <option key={c} value={c}>{c.toUpperCase()}</option>)}
                  </select>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={submitting}>{submitting ? 'Creating...' : 'Create Application'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast toast-${toast.type}`}>{toast.message}</div>}
    </div>
  );
}