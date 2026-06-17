import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_loan_applications, list_customers, create_loan_application, update_loan_application, delete_loan_application } from '../api-client';
import type { LoanApplicationResponse, LoanApplicationCreate, LoanApplicationUpdate, LoanApplicationListParams, CustomerResponse, LoanType, LoanApplicationStatus } from '../types';
import { LOAN_TYPE_OPTIONS, LOAN_APPLICATION_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
const LoanApplicationsPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [applications, setApplications] = useState<LoanApplicationResponse[]>([]);
  const [customers, setCustomers] = useState<CustomerResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const initialStatus = searchParams.get('status') || '';
  const [filters, setFilters] = useState<LoanApplicationListParams>({ status: initialStatus as LoanApplicationStatus | '' });
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [searchInput, setSearchInput] = useState('');
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editApp, setEditApp] = useState<LoanApplicationResponse | null>(null);
  const [formData, setFormData] = useState<LoanApplicationCreate>({
    customer_id: '', loan_type: 'personal', requested_amount: 0, requested_term_months: 12, purpose: ''
  });
  const [editFormData, setEditFormData] = useState<LoanApplicationUpdate>({});
  const [submitting, setSubmitting] = useState(false);
  const loadData = async (params: LoanApplicationListParams) => {
    setLoading(true);
    setError(null);
    try {
      const res = await list_loan_applications({ ...params, page, page_size: 20 });
      setApplications(res.items);
      setTotal(res.total);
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
    loadData(filters);
  }, [filters, page]);
  useEffect(() => {
    loadCustomers();
  }, []);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleSearchChange = (value: string) => {
    setSearchInput(value);
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => {
      setFilters((f) => ({ ...f, search: value }));
      setPage(1);
    }, 300);
    setDebounce(t);
  };
  const handleCreate = async () => {
    setSubmitting(true);
    try {
      await create_loan_application(formData);
      setToast({ message: 'Application created successfully', type: 'success' });
      setShowCreateModal(false);
      setFormData({ customer_id: '', loan_type: 'personal', requested_amount: 0, requested_term_months: 12, purpose: '' });
      loadData(filters);
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };
  const openEdit = (app: LoanApplicationResponse) => {
    if (app.status !== 'draft') return;
    setEditApp(app);
    setEditFormData({
      requested_amount: app.requested_amount,
      requested_term_months: app.requested_term_months,
      purpose: app.purpose,
      collateral_description: app.collateral_description || '',
      collateral_value: app.collateral_value || undefined
    });
    setShowEditModal(true);
  };
  const handleUpdate = async () => {
    if (!editApp) return;
    setSubmitting(true);
    try {
      await update_loan_application(editApp.id, editFormData);
      setToast({ message: 'Application updated successfully', type: 'success' });
      setShowEditModal(false);
      loadData(filters);
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (id: string, status: LoanApplicationStatus) => {
    if (status !== 'draft') return;
    if (!window.confirm('Are you sure you want to delete this application?')) return;
    try {
      await delete_loan_application(id);
      setToast({ message: 'Application deleted successfully', type: 'success' });
      loadData(filters);
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    }
  };
  const formatDate = (d: string) => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const formatCurrency = (val: number) => `$${val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const statusPill = (status: LoanApplicationStatus) => {
    const map: Record<LoanApplicationStatus, string> = {
      draft: 'pill-gray', submitted: 'pill-blue', under_review: 'pill-yellow',
      approved: 'pill-green', rejected: 'pill-red', disbursed: 'pill-purple'
    };
    return <span className={`pill ${map[status]}`}>{status.replace('_', ' ')}</span>;
  };
  const loanTypePill = (type: LoanType) => {
    const map: Record<LoanType, string> = { personal: 'pill-blue', home: 'pill-green', auto: 'pill-orange' };
    return <span className={`pill ${map[type]}`}>{type}</span>;
  };
  const columns: Column<LoanApplicationResponse>[] = [
    { key: 'application_number', header: 'Application #' },
    { key: 'customer_name', header: 'Customer' },
    { key: 'loan_type', header: 'Type', render: (v) => loanTypePill(v as LoanType) },
    { key: 'requested_amount', header: 'Amount', render: (v) => formatCurrency(Number(v)) },
    { key: 'status', header: 'Status', render: (v) => statusPill(v as LoanApplicationStatus) },
    { key: 'credit_score_at_application', header: 'Credit Score', render: (v) => v ? String(v) : '-' },
    { key: 'created_at', header: 'Created', render: (v) => formatDate(String(v)) }
  ];
  return (
    <div>
      <div className="page-header">
        <h2 className="page-title">Loan Applications ({total})</h2>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ New Application</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input className="input" type="text" placeholder="Search by application #..." value={searchInput} onChange={(e) => handleSearchChange(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Loan Type</label>
          <select className="select" value={filters.loan_type || ''} onChange={(e) => { setFilters((f) => ({ ...f, loan_type: e.target.value as LoanType | '' })); setPage(1); }}>
            <option value="">All</option>
            {LOAN_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="select" value={filters.status || ''} onChange={(e) => { setFilters((f) => ({ ...f, status: e.target.value as LoanApplicationStatus | '' })); setPage(1); }}>
            <option value="">All</option>
            {LOAN_APPLICATION_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
      </div>
      {loading ? (
        <div className="loading"><div className="spinner"></div>Loading...</div>
      ) : error ? (
        <div className="card"><p style={{ color: 'var(--danger)' }}>Error: {error}</p></div>
      ) : (
        <>
          <DataTable
            data={applications}
            columns={columns}
            keyField="id"
            actions={(row) => (
              <>
                <button className="btn btn-icon btn-sm" title="View" onClick={() => navigate(`/loan-applications/${row.id}`)}>
                  <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                </button>
                {row.status === 'draft' && (
                  <>
                    <button className="btn btn-icon btn-sm" title="Edit" onClick={() => openEdit(row)}>
                      <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                    </button>
                    <button className="btn btn-icon btn-sm" title="Delete" onClick={() => handleDelete(row.id, row.status)}>
                      <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                    </button>
                  </>
                )}
              </>
            )}
          />
          {totalPages > 1 && (
            <div className="pagination">
              <span className="pagination-info">Page {page} of {totalPages}</span>
              <div className="pagination-controls">
                <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>
                <button className="btn btn-secondary btn-sm" disabled={page === totalPages} onClick={() => setPage(page + 1)}>Next</button>
              </div>
            </div>
          )}
        </>
      )}
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">New Loan Application</h3>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Customer <span className="required">*</span></label>
                <select className="form-input" value={formData.customer_id} onChange={(e) => setFormData({ ...formData, customer_id: e.target.value })}>
                  <option value="">Select customer...</option>
                  {customers.map((c) => <option key={c.id} value={c.id}>{c.full_name} ({c.customer_number})</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Loan Type <span className="required">*</span></label>
                <select className="form-input" value={formData.loan_type} onChange={(e) => setFormData({ ...formData, loan_type: e.target.value as LoanType })}>
                  {LOAN_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Requested Amount <span className="required">*</span></label>
                  <input className="form-input" type="number" value={formData.requested_amount} onChange={(e) => setFormData({ ...formData, requested_amount: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Term (months) <span className="required">*</span></label>
                  <input className="form-input" type="number" min={12} max={360} value={formData.requested_term_months} onChange={(e) => setFormData({ ...formData, requested_term_months: Number(e.target.value) })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Purpose <span className="required">*</span></label>
                <textarea className="form-input form-textarea" value={formData.purpose} onChange={(e) => setFormData({ ...formData, purpose: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Collateral Description</label>
                <textarea className="form-input form-textarea" value={formData.collateral_description || ''} onChange={(e) => setFormData({ ...formData, collateral_description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Collateral Value</label>
                <input className="form-input" type="number" value={formData.collateral_value || ''} onChange={(e) => setFormData({ ...formData, collateral_value: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" disabled={submitting} onClick={handleCreate}>{submitting ? 'Creating...' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {showEditModal && editApp && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Application</h3>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Requested Amount</label>
                  <input className="form-input" type="number" value={editFormData.requested_amount || 0} onChange={(e) => setEditFormData({ ...editFormData, requested_amount: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Term (months)</label>
                  <input className="form-input" type="number" min={12} max={360} value={editFormData.requested_term_months || 12} onChange={(e) => setEditFormData({ ...editFormData, requested_term_months: Number(e.target.value) })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Purpose</label>
                <textarea className="form-input form-textarea" value={editFormData.purpose || ''} onChange={(e) => setEditFormData({ ...editFormData, purpose: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Collateral Description</label>
                <textarea className="form-input form-textarea" value={editFormData.collateral_description || ''} onChange={(e) => setEditFormData({ ...editFormData, collateral_description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Collateral Value</label>
                <input className="form-input" type="number" value={editFormData.collateral_value || ''} onChange={(e) => setEditFormData({ ...editFormData, collateral_value: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" disabled={submitting} onClick={handleUpdate}>{submitting ? 'Saving...' : 'Save Changes'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
};
export default LoanApplicationsPage;