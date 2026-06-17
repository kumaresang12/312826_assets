import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_loan_applications, create_loan_application, update_loan_application, delete_loan_application, list_customers } from '../api-client';
import type { LoanApplicationResponse, LoanApplicationCreateRequest, LoanApplicationUpdateRequest, LoanApplicationListParams, LoanType, LoanStatus, CustomerResponse } from '../types';
import { LOAN_TYPE_OPTIONS, LOAN_STATUS_OPTIONS, COLLATERAL_TYPE_OPTIONS } from '../types';
export default function LoanApplicationsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [applications, setApplications] = useState<LoanApplicationResponse[]>([]);
  const [customers, setCustomers] = useState<CustomerResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<LoanApplicationListParams>({
    search: '',
    loan_type: (searchParams.get('loan_type') as LoanType) || undefined,
    status: (searchParams.get('status') as LoanStatus) || undefined,
    customer_id: searchParams.get('customer_id') || undefined,
    page: 1,
    page_size: 20
  });
  const [showModal, setShowModal] = useState(searchParams.get('create') === 'true');
  const [editingApp, setEditingApp] = useState<LoanApplicationResponse | null>(null);
  const [form, setForm] = useState<LoanApplicationCreateRequest>({
    customer_id: '', loan_type: 'personal', loan_amount: 0, tenure_months: 12, purpose: ''
  });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (params: LoanApplicationListParams) => {
    setLoading(true);
    try {
      const data = await list_loan_applications(params);
      setApplications(data.items);
      setTotal(data.total);
      setPage(data.page);
      setTotalPages(data.total_pages);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  const loadCustomers = async () => {
    try {
      const data = await list_customers({ page_size: 100, kyc_status: 'verified' });
      setCustomers(data.items);
    } catch (e) {
      console.error(e);
    }
  };
  useEffect(() => {
    loadData(filters);
    loadCustomers();
  }, [filters]);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const handleSearchChange = (value: string) => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setFilters(prev => ({ ...prev, search: value, page: 1 }));
    }, 300);
    setDebounceTimer(timer);
  };
  const handleCreate = () => {
    setEditingApp(null);
    setForm({ customer_id: '', loan_type: 'personal', loan_amount: 0, tenure_months: 12, purpose: '' });
    setShowModal(true);
  };
  const handleEdit = (app: LoanApplicationResponse) => {
    if (app.status !== 'draft') return;
    setEditingApp(app);
    setForm({
      customer_id: app.customer_id,
      loan_type: app.loan_type,
      loan_amount: app.loan_amount,
      tenure_months: app.tenure_months,
      purpose: app.purpose,
      collateral_type: app.collateral_type || undefined,
      collateral_value: app.collateral_value || undefined,
      collateral_description: app.collateral_description || undefined
    });
    setShowModal(true);
  };
  const handleDelete = async (app: LoanApplicationResponse) => {
    if (app.status !== 'draft') return;
    if (!window.confirm(`Delete application "${app.application_number}"?`)) return;
    try {
      await delete_loan_application(app.id);
      showToast('Application deleted', 'success');
      loadData(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingApp) {
        const updateData: LoanApplicationUpdateRequest = {
          loan_amount: form.loan_amount,
          tenure_months: form.tenure_months,
          purpose: form.purpose,
          collateral_type: form.collateral_type,
          collateral_value: form.collateral_value,
          collateral_description: form.collateral_description
        };
        await update_loan_application(editingApp.id, updateData);
        showToast('Application updated', 'success');
      } else {
        await create_loan_application(form);
        showToast('Application created', 'success');
      }
      setShowModal(false);
      loadData(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount);
  };
  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  };
  const columns: Column<LoanApplicationResponse>[] = [
    { key: 'application_number', header: 'Application #' },
    { key: 'customer_name', header: 'Customer' },
    { key: 'loan_type', header: 'Type', render: (val) => <span className={`pill pill-${val}`}>{String(val)}</span> },
    { key: 'loan_amount', header: 'Amount', render: (val) => formatCurrency(Number(val)) },
    { key: 'tenure_months', header: 'Tenure', render: (val) => `${val} months` },
    { key: 'status', header: 'Status', render: (val) => <span className={`pill pill-${val}`}>{String(val).replace('_', ' ')}</span> },
    { key: 'created_at', header: 'Created', render: (val) => formatDate(String(val)) }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Loan Applications</h1>
        <button className="btn btn-primary" onClick={handleCreate}>+ New Application</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input type="text" className="filter-input" placeholder="Application #..." defaultValue={filters.search} onChange={e => handleSearchChange(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Loan Type</label>
          <select className="filter-select" value={filters.loan_type || ''} onChange={e => setFilters(prev => ({ ...prev, loan_type: e.target.value as LoanType || undefined, page: 1 }))}>
            <option value="">All</option>
            {LOAN_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(prev => ({ ...prev, status: e.target.value as LoanStatus || undefined, page: 1 }))}>
            <option value="">All</option>
            {LOAN_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
      </div>
      {loading ? (
        <div className="loading"><div className="spinner"></div>Loading applications...</div>
      ) : (
        <>
          <DataTable
            data={applications}
            columns={columns}
            keyField="id"
            onRowClick={(row) => navigate(`/loan-applications/${row.id}`)}
            actions={(row) => (
              <div className="actions">
                <button className="action-btn" onClick={() => navigate(`/loan-applications/${row.id}`)}>👁️</button>
                {row.status === 'draft' && <button className="action-btn" onClick={() => handleEdit(row)}>✏️</button>}
                {row.status === 'draft' && <button className="action-btn danger" onClick={() => handleDelete(row)}>🗑️</button>}
              </div>
            )}
          />
          <div className="pagination">
            <span className="pagination-info">Showing {applications.length} of {total}</span>
            <div className="pagination-btns">
              <button className="btn btn-secondary btn-sm" disabled={page <= 1} onClick={() => setFilters(p => ({ ...p, page: page - 1 }))}>Previous</button>
              <button className="btn btn-secondary btn-sm" disabled={page >= totalPages} onClick={() => setFilters(p => ({ ...p, page: page + 1 }))}>Next</button>
            </div>
          </div>
        </>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editingApp ? 'Edit Application' : 'New Loan Application'}</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Customer <span className="required">*</span></label>
                  <select className="form-select" required value={form.customer_id} onChange={e => setForm({ ...form, customer_id: e.target.value })} disabled={!!editingApp}>
                    <option value="">Select customer...</option>
                    {customers.map(c => <option key={c.id} value={c.id}>{c.full_name} ({c.customer_number})</option>)}
                  </select>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Loan Type <span className="required">*</span></label>
                    <select className="form-select" required value={form.loan_type} onChange={e => setForm({ ...form, loan_type: e.target.value as LoanType })} disabled={!!editingApp}>
                      {LOAN_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Loan Amount <span className="required">*</span></label>
                    <input className="form-input" type="number" min={10000} required value={form.loan_amount || ''} onChange={e => setForm({ ...form, loan_amount: Number(e.target.value) })} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Tenure (months) <span className="required">*</span></label>
                  <input className="form-input" type="number" min={6} max={360} required value={form.tenure_months} onChange={e => setForm({ ...form, tenure_months: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Purpose <span className="required">*</span></label>
                  <textarea className="form-textarea" required value={form.purpose} onChange={e => setForm({ ...form, purpose: e.target.value })} />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Collateral Type</label>
                    <select className="form-select" value={form.collateral_type || ''} onChange={e => setForm({ ...form, collateral_type: e.target.value as typeof COLLATERAL_TYPE_OPTIONS[number] || undefined })}>
                      <option value="">None</option>
                      {COLLATERAL_TYPE_OPTIONS.filter(t => t !== 'none').map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Collateral Value</label>
                    <input className="form-input" type="number" min={0} value={form.collateral_value || ''} onChange={e => setForm({ ...form, collateral_value: e.target.value ? Number(e.target.value) : undefined })} />
                  </div>
                </div>
                {form.collateral_type && form.collateral_type !== 'none' && (
                  <div className="form-group">
                    <label className="form-label">Collateral Description</label>
                    <textarea className="form-textarea" value={form.collateral_description || ''} onChange={e => setForm({ ...form, collateral_description: e.target.value })} />
                  </div>
                )}
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}