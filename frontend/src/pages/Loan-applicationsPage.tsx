import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_loan_applications, create_loan_application, update_loan_application, delete_loan_application, list_customers } from '../api-client';
import type { LoanApplicationResponse, LoanApplicationCreate, LoanApplicationUpdate, LoanApplicationListParams, CustomerResponse, LoanType, LoanStatus } from '../types';
import { LOAN_TYPE_OPTIONS, LOAN_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
const formatDate = (d: string) => new Date(d).toLocaleDateString('en-IN');
const formatCurrency = (n: number) => '₹' + n.toLocaleString('en-IN');
const typePillClass = (t: string) => {
  const m: Record<string, string> = { personal: 'pill-blue', home: 'pill-green', auto: 'pill-purple', sme: 'pill-orange' };
  return m[t] || 'pill-gray';
};
const statusPillClass = (s: string) => {
  const m: Record<string, string> = { draft: 'pill-gray', submitted: 'pill-blue', under_review: 'pill-yellow', approved: 'pill-green', rejected: 'pill-red', disbursed: 'pill-teal', closed: 'pill-gray' };
  return m[s] || 'pill-gray';
};
export default function LoanApplicationsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [applications, setApplications] = useState<LoanApplicationResponse[]>([]);
  const [customers, setCustomers] = useState<CustomerResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<LoanApplicationListParams>({
    page: 1, page_size: 20,
    status: (searchParams.get('status') as LoanStatus) || undefined,
    loan_type: (searchParams.get('loan_type') as LoanType) || undefined,
  });
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<LoanApplicationResponse | null>(null);
  const [form, setForm] = useState<LoanApplicationCreate>({ customer_id: '', loan_type: 'personal', requested_amount: 0, requested_tenure_months: 12, purpose: '' });
  const [saving, setSaving] = useState(false);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const showToast = (msg: string, type: 'success' | 'error' = 'success') => { setToast({ msg, type }); setTimeout(() => setToast(null), 3000); };
  useEffect(() => {
    const loadCustomers = async () => {
      try { const res = await list_customers({ page_size: 100 }); setCustomers(res.items); }
      catch (e) { console.error(e); }
    };
    loadCustomers();
  }, []);
  const loadData = async (p: LoanApplicationListParams) => {
    setLoading(true);
    try {
      const res = await list_loan_applications(p);
      setApplications(res.items);
      setTotal(res.total);
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  const handleSearch = (v: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => setFilters({ ...filters, search: v || undefined, page: 1 }), 400));
  };
  const openCreate = () => {
    setEditItem(null);
    setForm({ customer_id: '', loan_type: 'personal', requested_amount: 0, requested_tenure_months: 12, purpose: '' });
    setModalOpen(true);
  };
  const openEdit = (a: LoanApplicationResponse) => {
    if (a.status !== 'draft') return;
    setEditItem(a);
    setForm({ customer_id: a.customer_id, loan_type: a.loan_type, requested_amount: a.requested_amount, requested_tenure_months: a.requested_tenure_months, purpose: a.purpose, collateral_details: a.collateral_details || undefined, employer_name: a.employer_name || undefined, years_at_current_job: a.years_at_current_job || undefined });
    setModalOpen(true);
  };
  const handleSubmit = async () => {
    setSaving(true);
    try {
      if (editItem) {
        const { customer_id, loan_type, ...updateData } = form;
        void customer_id; void loan_type;
        const updated = await update_loan_application(editItem.id, updateData as LoanApplicationUpdate);
        setApplications(applications.map(a => a.id === updated.id ? updated : a));
        showToast('Application updated');
      } else {
        const created = await create_loan_application(form);
        setApplications([created, ...applications]);
        showToast('Application created');
      }
      setModalOpen(false);
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSaving(false); }
  };
  const handleDelete = async (id: string, status: string) => {
    if (status !== 'draft') { showToast('Only draft applications can be deleted', 'error'); return; }
    if (!window.confirm('Delete this application?')) return;
    try { await delete_loan_application(id); setApplications(applications.filter(a => a.id !== id)); showToast('Application deleted'); }
    catch (e) { showToast((e as Error).message, 'error'); }
  };
  const columns: Column<LoanApplicationResponse>[] = [
    { key: 'application_number', header: 'Application #' },
    { key: 'customer_name', header: 'Customer' },
    { key: 'loan_type', header: 'Type', render: (v) => <span className={`pill ${typePillClass(v as string)}`}>{v as string}</span> },
    { key: 'requested_amount', header: 'Amount', render: (v) => formatCurrency(v as number) },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill ${statusPillClass(v as string)}`}>{v as string}</span> },
    { key: 'created_at', header: 'Created', render: (v) => formatDate(v as string) },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Loan Applications</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ New Application</button>
      </div>
      <div className="card">
        <div className="filters-bar">
          <div className="filter-group">
            <span className="filter-label">Search</span>
            <input className="input" placeholder="Application #..." onChange={(e) => handleSearch(e.target.value)} />
          </div>
          <div className="filter-group">
            <span className="filter-label">Loan Type</span>
            <select className="input" value={filters.loan_type || ''} onChange={(e) => setFilters({ ...filters, loan_type: e.target.value as LoanType || undefined, page: 1 })}>
              <option value="">All</option>
              {LOAN_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div className="filter-group">
            <span className="filter-label">Status</span>
            <select className="input" value={filters.status || ''} onChange={(e) => setFilters({ ...filters, status: e.target.value as LoanStatus || undefined, page: 1 })}>
              <option value="">All</option>
              {LOAN_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
            </select>
          </div>
          <div className="filter-group">
            <span className="filter-label">Sort By</span>
            <select className="input" value={filters.sort_by || 'created_at'} onChange={(e) => setFilters({ ...filters, sort_by: e.target.value as LoanApplicationListParams['sort_by'] })}>
              <option value="created_at">Created Date</option>
              <option value="amount">Amount</option>
              <option value="status">Status</option>
            </select>
          </div>
        </div>
        {loading ? <div className="loading"><div className="spinner"></div></div> : (
          <>
            <DataTable data={applications} columns={columns} keyField="id" actions={(row) => (
              <>
                <button className="action-btn view" title="View" onClick={() => navigate(`/loan-applications/${row.id}`)}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg></button>
                {row.status === 'draft' && <button className="action-btn edit" title="Edit" onClick={() => openEdit(row)}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg></button>}
                {row.status === 'draft' && <button className="action-btn delete" title="Delete" onClick={() => handleDelete(row.id, row.status)}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg></button>}
              </>
            )} />
            <div className="pagination">
              <span className="pagination-info">Showing {applications.length} of {total}</span>
              <div className="pagination-controls">
                <button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Previous</button>
                <button className="btn btn-secondary btn-sm" disabled={applications.length < (filters.page_size || 20)} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Application' : 'New Loan Application'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>
            </div>
            <div className="modal-body">
              {!editItem && (
                <div className="form-group">
                  <label className="form-label">Customer <span className="required">*</span></label>
                  <select className="form-input" value={form.customer_id} onChange={(e) => setForm({ ...form, customer_id: e.target.value })}>
                    <option value="">Select customer...</option>
                    {customers.map(c => <option key={c.id} value={c.id}>{c.first_name} {c.last_name} ({c.customer_number})</option>)}
                  </select>
                </div>
              )}
              {!editItem && (
                <div className="form-group">
                  <label className="form-label">Loan Type <span className="required">*</span></label>
                  <select className="form-input" value={form.loan_type} onChange={(e) => setForm({ ...form, loan_type: e.target.value as LoanType })}>
                    {LOAN_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
              )}
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Requested Amount <span className="required">*</span></label>
                  <input className="form-input" type="number" value={form.requested_amount || ''} onChange={(e) => setForm({ ...form, requested_amount: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Tenure (Months) <span className="required">*</span></label>
                  <input className="form-input" type="number" value={form.requested_tenure_months || ''} onChange={(e) => setForm({ ...form, requested_tenure_months: Number(e.target.value) })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Purpose <span className="required">*</span></label>
                <textarea className="form-input" value={form.purpose} onChange={(e) => setForm({ ...form, purpose: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Collateral Details</label>
                <textarea className="form-input" value={form.collateral_details || ''} onChange={(e) => setForm({ ...form, collateral_details: e.target.value || undefined })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Employer Name</label>
                  <input className="form-input" value={form.employer_name || ''} onChange={(e) => setForm({ ...form, employer_name: e.target.value || undefined })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Years at Current Job</label>
                  <input className="form-input" type="number" value={form.years_at_current_job || ''} onChange={(e) => setForm({ ...form, years_at_current_job: e.target.value ? Number(e.target.value) : undefined })} />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}