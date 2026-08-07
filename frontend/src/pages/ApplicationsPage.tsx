import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_applications, create_application, delete_application } from '../api-client';
import type { ApplicationResponse, ApplicationCreate, ApplicationListParams } from '../types';
import { APPLICATION_STATUS_OPTIONS, LOAN_PURPOSE_OPTIONS, EMPLOYMENT_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
const formatCurrency = (v: number) => '$' + v.toLocaleString('en-US', { maximumFractionDigits: 0 });
const statusPillClass = (s: string) => {
  const map: Record<string, string> = { draft: 'pill-gray', submitted: 'pill-blue', documents_pending: 'pill-yellow', under_review: 'pill-orange', approved: 'pill-green', conditionally_approved: 'pill-teal', denied: 'pill-red', committee_review: 'pill-purple' };
  return map[s] || 'pill-gray';
};
export default function ApplicationsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [apps, setApps] = useState<ApplicationResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [filters, setFilters] = useState<ApplicationListParams>({
    status: searchParams.get('status') || '',
    applicant_name: '',
    min_loan_amount: undefined,
    max_loan_amount: undefined,
  });
  const [form, setForm] = useState<ApplicationCreate>({
    applicant_first_name: '',
    applicant_last_name: '',
    applicant_email: '',
    applicant_phone: '',
    loan_amount: 100000,
    property_value: 150000,
    property_address: '',
    loan_purpose: 'purchase',
  });
  const [submitting, setSubmitting] = useState(false);
  const loadData = async (f: ApplicationListParams, p: number) => {
    setLoading(true);
    try {
      const data = await list_applications({ ...f, page: p, page_size: 20 });
      setApps(data.items);
      setTotal(data.total);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(filters, page); }, [filters, page]);
  const handleCreate = async () => {
    setSubmitting(true);
    try {
      await create_application(form);
      setShowModal(false);
      setForm({ applicant_first_name: '', applicant_last_name: '', applicant_email: '', applicant_phone: '', loan_amount: 100000, property_value: 150000, property_address: '', loan_purpose: 'purchase' });
      setToast('Application created');
      loadData(filters, page);
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this application?')) return;
    try {
      await delete_application(id);
      setToast('Application deleted');
      loadData(filters, page);
    } catch (e) { setToast((e as Error).message); }
  };
  const columns: Column<ApplicationResponse>[] = [
    { key: 'application_number', header: 'Application #' },
    { key: 'applicant_first_name', header: 'Applicant Name', render: (_, r) => `${r.applicant_first_name} ${r.applicant_last_name}` },
    { key: 'loan_amount', header: 'Loan Amount', render: (v) => formatCurrency(v as number) },
    { key: 'property_value', header: 'Property Value', render: (v) => formatCurrency(v as number) },
    { key: 'dti_ratio', header: 'DTI %', render: (v) => v !== null ? `${(v as number).toFixed(1)}%` : '-' },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill ${statusPillClass(v as string)}`}>{String(v).replace(/_/g, ' ')}</span> },
    { key: 'assigned_to', header: 'Assigned To', render: (v) => v ? String(v).slice(0, 8) + '...' : '-' },
    { key: 'created_at', header: 'Created', render: (v) => new Date(v as string).toLocaleDateString() },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Applications</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-secondary" onClick={() => loadData(filters, page)}>🔄 Refresh</button>
          <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ New Application</button>
        </div>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" value={filters.status || ''} onChange={(e) => setFilters({ ...filters, status: e.target.value })}>
            <option value="">All</option>
            {APPLICATION_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Applicant Name</label>
          <input className="filter-input" placeholder="Search..." value={filters.applicant_name || ''} onChange={(e) => setFilters({ ...filters, applicant_name: e.target.value })} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Min Loan</label>
          <input className="filter-input" type="number" placeholder="0" value={filters.min_loan_amount || ''} onChange={(e) => setFilters({ ...filters, min_loan_amount: e.target.value ? Number(e.target.value) : undefined })} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Max Loan</label>
          <input className="filter-input" type="number" placeholder="5000000" value={filters.max_loan_amount || ''} onChange={(e) => setFilters({ ...filters, max_loan_amount: e.target.value ? Number(e.target.value) : undefined })} />
        </div>
      </div>
      <div className="card">
        <div className="card-body">
          {loading ? <div className="loading">Loading...</div> : (
            <DataTable<ApplicationResponse>
              data={apps}
              columns={columns}
              onRowClick={(r) => navigate(`/applications/${r.id}`)}
              actions={(r) => (
                <div className="actions-row">
                  <button className="btn btn-sm btn-secondary" onClick={() => navigate(`/applications/${r.id}`)}>View</button>
                  <button className="btn btn-sm btn-danger" onClick={() => handleDelete(r.id)}>Delete</button>
                </div>
              )}
            />
          )}
        </div>
      </div>
      <div className="pagination">
        <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setPage(page - 1)}>Prev</button>
        <span className="pagination-info">Page {page} of {Math.ceil(total / 20) || 1}</span>
        <button className="btn btn-secondary btn-sm" disabled={page * 20 >= total} onClick={() => setPage(page + 1)}>Next</button>
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">New Application</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">First Name</label>
                  <input className="form-input" value={form.applicant_first_name} onChange={(e) => setForm({ ...form, applicant_first_name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Last Name</label>
                  <input className="form-input" value={form.applicant_last_name} onChange={(e) => setForm({ ...form, applicant_last_name: e.target.value })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Email</label>
                  <input className="form-input" type="email" value={form.applicant_email} onChange={(e) => setForm({ ...form, applicant_email: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Phone</label>
                  <input className="form-input" value={form.applicant_phone} onChange={(e) => setForm({ ...form, applicant_phone: e.target.value })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Loan Amount</label>
                  <input className="form-input" type="number" value={form.loan_amount} onChange={(e) => setForm({ ...form, loan_amount: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Property Value</label>
                  <input className="form-input" type="number" value={form.property_value} onChange={(e) => setForm({ ...form, property_value: Number(e.target.value) })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label required">Property Address</label>
                <input className="form-input" value={form.property_address} onChange={(e) => setForm({ ...form, property_address: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Loan Purpose</label>
                  <select className="form-select" value={form.loan_purpose} onChange={(e) => setForm({ ...form, loan_purpose: e.target.value as ApplicationCreate['loan_purpose'] })}>
                    {LOAN_PURPOSE_OPTIONS.map((o) => <option key={o} value={o}>{o.replace(/_/g, ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Employment Status</label>
                  <select className="form-select" value={form.employment_status || ''} onChange={(e) => setForm({ ...form, employment_status: e.target.value as ApplicationCreate['employment_status'] || undefined })}>
                    <option value="">Select...</option>
                    {EMPLOYMENT_STATUS_OPTIONS.map((o) => <option key={o} value={o}>{o.replace(/_/g, ' ')}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Monthly Income</label>
                  <input className="form-input" type="number" value={form.monthly_income || ''} onChange={(e) => setForm({ ...form, monthly_income: e.target.value ? Number(e.target.value) : undefined })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Monthly Debt</label>
                  <input className="form-input" type="number" value={form.monthly_debt || ''} onChange={(e) => setForm({ ...form, monthly_debt: e.target.value ? Number(e.target.value) : undefined })} />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" disabled={submitting} onClick={handleCreate}>{submitting ? 'Creating...' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.includes('created') || toast.includes('deleted') ? 'success' : 'error'}`} onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}