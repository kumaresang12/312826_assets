import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_applications, create_application, delete_application, list_customers } from '../api-client';
import type { ApplicationResponse, ApplicationCreate, ApplicationStatus, CustomerResponse, LoanPurpose, LoanTerm, EmploymentStatus } from '../types';
import { APPLICATION_STATUS_OPTIONS, LOAN_PURPOSE_OPTIONS, LOAN_TERM_OPTIONS, EMPLOYMENT_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

function formatCurrency(val: number): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 0 }).format(val);
}

function formatDate(dateStr: string | null): string {
  if (!dateStr) return '-';
  return new Date(dateStr).toLocaleDateString();
}

function getStatusPillClass(status: string): string {
  const map: Record<string, string> = {
    DRAFT: 'pill-gray', SUBMITTED: 'pill-blue', UNDER_REVIEW: 'pill-yellow',
    APPROVED: 'pill-green', REJECTED: 'pill-red', FUNDED: 'pill-purple'
  };
  return map[status] || 'pill-gray';
}

export default function ApplicationsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [applications, setApplications] = useState<ApplicationResponse[]>([]);
  const [customers, setCustomers] = useState<CustomerResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [statusFilter, setStatusFilter] = useState<ApplicationStatus | ''>(searchParams.get('status') as ApplicationStatus || '');
  const [searchFilter, setSearchFilter] = useState('');
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [form, setForm] = useState<ApplicationCreate>({
    customer_id: '',
    loan_amount: 10000,
    loan_purpose: 'DEBT_CONSOLIDATION',
    loan_term_months: 24
  });

  const loadData = async (p: number, status?: ApplicationStatus | '', search?: string) => {
    setLoading(true);
    try {
      const res = await list_applications({
        page: p,
        page_size: 20,
        status: status || undefined,
        search: search || undefined
      });
      setApplications(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      setError((e as Error).message);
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
    loadData(1, statusFilter, searchFilter);
    loadCustomers();
  }, []);

  useEffect(() => {
    if (debounce) clearTimeout(debounce);
    const timer = setTimeout(() => {
      loadData(1, statusFilter, searchFilter);
    }, 300);
    setDebounce(timer);
    return () => clearTimeout(timer);
  }, [statusFilter, searchFilter]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const handleCreate = async () => {
    if (!form.customer_id) {
      setToast({ message: 'Please select a customer', type: 'error' });
      return;
    }
    setSubmitting(true);
    try {
      const created = await create_application(form);
      setApplications(prev => [created, ...prev]);
      setShowModal(false);
      setForm({ customer_id: '', loan_amount: 10000, loan_purpose: 'DEBT_CONSOLIDATION', loan_term_months: 24 });
      setToast({ message: 'Application created successfully', type: 'success' });
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (app: ApplicationResponse) => {
    if (app.status !== 'DRAFT') {
      setToast({ message: 'Only draft applications can be deleted', type: 'error' });
      return;
    }
    if (!window.confirm(`Delete application ${app.application_number}?`)) return;
    setDeleting(app.id);
    try {
      await delete_application(app.id);
      setApplications(prev => prev.filter(a => a.id !== app.id));
      setToast({ message: 'Application deleted', type: 'success' });
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setDeleting(null);
    }
  };

  const columns: Column<ApplicationResponse>[] = [
    { key: 'application_number', header: 'Application #' },
    { key: 'customer_name', header: 'Customer' },
    { key: 'loan_amount', header: 'Amount', render: (v) => formatCurrency(v as number) },
    { key: 'loan_purpose', header: 'Purpose', render: (v) => String(v).replace(/_/g, ' ') },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill ${getStatusPillClass(String(v))}`}>{v}</span> },
    { key: 'submitted_at', header: 'Submitted', render: (v) => formatDate(v as string | null) },
    { key: 'created_at', header: 'Created', render: (v) => formatDate(v as string) },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div style={{ display: 'flex', gap: '8px' }}>
          <button className="btn btn-sm btn-secondary" onClick={(e) => { e.stopPropagation(); navigate(`/applications/${row.id}`); }}>View</button>
          <button
            className="icon-btn"
            onClick={(e) => { e.stopPropagation(); handleDelete(row); }}
            disabled={row.status !== 'DRAFT' || deleting === row.id}
            title={row.status !== 'DRAFT' ? 'Only drafts can be deleted' : 'Delete'}
          >
            {deleting === row.id ? '...' : '🗑️'}
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Applications</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ New Application</button>
      </div>
      <div className="filters">
        <select
          className="filter-select"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as ApplicationStatus | '')}
        >
          <option value="">All Statuses</option>
          {APPLICATION_STATUS_OPTIONS.map(s => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <input
          className="filter-input"
          type="text"
          placeholder="Search by application #..."
          value={searchFilter}
          onChange={(e) => setSearchFilter(e.target.value)}
        />
      </div>
      {error && <div className="error">{error}</div>}
      <div className="card">
        {loading ? (
          <div className="loading">Loading applications...</div>
        ) : (
          <>
            <DataTable
              data={applications}
              columns={columns}
              emptyMessage="No applications found"
            />
            {totalPages > 1 && (
              <div className="pagination">
                <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => loadData(page - 1, statusFilter, searchFilter)}>Previous</button>
                <span className="pagination-info">Page {page} of {totalPages} ({total} total)</span>
                <button className="btn btn-secondary btn-sm" disabled={page === totalPages} onClick={() => loadData(page + 1, statusFilter, searchFilter)}>Next</button>
              </div>
            )}
          </>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2 className="modal-title">New Application</h2>
            <div className="form-group">
              <label className="form-label">Customer *</label>
              <select className="form-select" value={form.customer_id} onChange={(e) => setForm({ ...form, customer_id: e.target.value })}>
                <option value="">Select customer...</option>
                {customers.map(c => (
                  <option key={c.id} value={c.id}>{c.full_name} ({c.email})</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Loan Amount *</label>
              <input className="form-input" type="number" min={1000} max={100000} value={form.loan_amount} onChange={(e) => setForm({ ...form, loan_amount: Number(e.target.value) })} />
            </div>
            <div className="form-group">
              <label className="form-label">Loan Purpose *</label>
              <select className="form-select" value={form.loan_purpose} onChange={(e) => setForm({ ...form, loan_purpose: e.target.value as LoanPurpose })}>
                {LOAN_PURPOSE_OPTIONS.map(p => (
                  <option key={p} value={p}>{p.replace(/_/g, ' ')}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Loan Term (months) *</label>
              <select className="form-select" value={form.loan_term_months} onChange={(e) => setForm({ ...form, loan_term_months: Number(e.target.value) as LoanTerm })}>
                {LOAN_TERM_OPTIONS.map(t => (
                  <option key={t} value={t}>{t} months</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Employment Status</label>
              <select className="form-select" value={form.employment_status || ''} onChange={(e) => setForm({ ...form, employment_status: e.target.value as EmploymentStatus || undefined })}>
                <option value="">Select...</option>
                {EMPLOYMENT_STATUS_OPTIONS.map(s => (
                  <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>
                ))}
              </select>
            </div>
            {(form.employment_status === 'EMPLOYED' || form.employment_status === 'SELF_EMPLOYED') && (
              <>
                <div className="form-group">
                  <label className="form-label">Employer Name</label>
                  <input className="form-input" type="text" value={form.employer_name || ''} onChange={(e) => setForm({ ...form, employer_name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Job Title</label>
                  <input className="form-input" type="text" value={form.job_title || ''} onChange={(e) => setForm({ ...form, job_title: e.target.value })} />
                </div>
              </>
            )}
            <div className="form-group">
              <label className="form-label">Annual Income</label>
              <input className="form-input" type="number" min={20000} max={1000000} value={form.annual_income || ''} onChange={(e) => setForm({ ...form, annual_income: e.target.value ? Number(e.target.value) : undefined })} />
            </div>
            <div className="form-group">
              <label className="form-label">Monthly Expenses</label>
              <input className="form-input" type="number" min={0} value={form.monthly_expenses || ''} onChange={(e) => setForm({ ...form, monthly_expenses: e.target.value ? Number(e.target.value) : undefined })} />
            </div>
            <div className="form-group">
              <label className="form-label">Existing Debt</label>
              <input className="form-input" type="number" min={0} value={form.existing_debt || ''} onChange={(e) => setForm({ ...form, existing_debt: e.target.value ? Number(e.target.value) : undefined })} />
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={submitting}>{submitting ? 'Creating...' : 'Create Application'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}