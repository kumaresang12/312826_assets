import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { get_loan_applications, create_loan_application, update_loan_application, delete_loan_application, get_customers } from '../api-client';
import type { LoanApplicationResponse, LoanApplicationCreate, LoanApplicationUpdate, LoanApplicationListParams, CustomerResponse } from '../types';
import { LOAN_TYPE_OPTIONS, LOAN_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
function formatDate(dateStr: string): string {
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-GB');
}
function formatCurrency(amount: number): string {
  return '₹' + amount.toLocaleString('en-IN');
}
function getLoanTypePillClass(type: string): string {
  if (type === 'personal') return 'pill pill-blue';
  if (type === 'home') return 'pill pill-green';
  if (type === 'auto') return 'pill pill-orange';
  return 'pill pill-purple';
}
function getStatusPillClass(status: string): string {
  if (status === 'draft') return 'pill pill-gray';
  if (status === 'submitted') return 'pill pill-blue';
  if (status === 'under_review') return 'pill pill-yellow';
  if (status === 'approved') return 'pill pill-green';
  if (status === 'rejected') return 'pill pill-red';
  return 'pill pill-purple';
}
function getRiskPillClass(risk: string | null): string {
  if (risk === 'low') return 'pill pill-green';
  if (risk === 'medium') return 'pill pill-yellow';
  if (risk === 'high') return 'pill pill-red';
  return 'pill pill-gray';
}
export default function LoanApplicationsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [applications, setApplications] = useState<LoanApplicationResponse[]>([]);
  const [customers, setCustomers] = useState<CustomerResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const initialStatus = searchParams.get('status') || '';
  const [filters, setFilters] = useState<LoanApplicationListParams>({ page: 1, page_size: 20, status: initialStatus as LoanApplicationListParams['status'] || undefined });
  const [showModal, setShowModal] = useState(false);
  const [editingApp, setEditingApp] = useState<LoanApplicationResponse | null>(null);
  const [form, setForm] = useState<LoanApplicationCreate>({
    customer_id: '', loan_type: 'personal', amount_requested: 0, tenure_months: 12, purpose: ''
  });
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadApplications = async (params: LoanApplicationListParams) => {
    setLoading(true);
    try {
      const data = await get_loan_applications(params);
      setApplications(data.items);
      setTotal(data.total);
      setPage(data.page);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const loadCustomers = async () => {
    try {
      const data = await get_customers({ page_size: 100 });
      setCustomers(data.items);
    } catch (e) {
      console.error(e);
    }
  };
  useEffect(() => {
    loadApplications(filters);
    loadCustomers();
  }, [filters]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => {
      setFilters(f => ({ ...f, search: value, page: 1 }));
    }, 300);
    setDebounce(t);
  };
  const handleLoanTypeFilter = (value: string) => {
    setFilters(f => ({ ...f, loan_type: value === 'all' ? undefined : value as LoanApplicationListParams['loan_type'], page: 1 }));
  };
  const handleStatusFilter = (value: string) => {
    setFilters(f => ({ ...f, status: value === 'all' ? undefined : value as LoanApplicationListParams['status'], page: 1 }));
  };
  const openCreateModal = () => {
    setEditingApp(null);
    setForm({ customer_id: '', loan_type: 'personal', amount_requested: 0, tenure_months: 12, purpose: '' });
    setShowModal(true);
  };
  const openEditModal = (app: LoanApplicationResponse) => {
    if (app.status !== 'draft') return;
    setEditingApp(app);
    setForm({
      customer_id: app.customer_id,
      loan_type: app.loan_type,
      amount_requested: app.amount_requested,
      tenure_months: app.tenure_months,
      purpose: app.purpose,
      collateral_value: app.collateral_value,
      vehicle_age_years: app.vehicle_age_years,
      business_age_years: app.business_age_years
    });
    setShowModal(true);
  };
  const handleSubmit = async () => {
    try {
      if (editingApp) {
        const updateData: LoanApplicationUpdate = {
          amount_requested: form.amount_requested,
          tenure_months: form.tenure_months,
          purpose: form.purpose,
          collateral_value: form.collateral_value,
          vehicle_age_years: form.vehicle_age_years,
          business_age_years: form.business_age_years
        };
        await update_loan_application(editingApp.id, updateData);
        setToast('Application updated successfully');
      } else {
        await create_loan_application(form);
        setToast('Application created successfully');
      }
      setShowModal(false);
      loadApplications(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this application?')) return;
    try {
      await delete_loan_application(id);
      setToast('Application deleted successfully');
      loadApplications(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const columns: Column<LoanApplicationResponse>[] = [
    { key: 'application_number', header: 'App #' },
    { key: 'customer_name', header: 'Customer' },
    { key: 'loan_type', header: 'Type', render: v => <span className={getLoanTypePillClass(String(v))}>{String(v)}</span> },
    { key: 'amount_requested', header: 'Amount', render: v => formatCurrency(v as number) },
    { key: 'tenure_months', header: 'Tenure', render: v => `${v} months` },
    { key: 'status', header: 'Status', render: v => <span className={getStatusPillClass(String(v))}>{String(v).replace('_', ' ')}</span> },
    { key: 'risk_category', header: 'Risk', render: v => v ? <span className={getRiskPillClass(v as string)}>{v}</span> : '-' },
    { key: 'created_at', header: 'Created', render: v => formatDate(String(v)) }
  ];
  return (
    <div>
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Loan Applications</h3>
          <button className="btn btn-primary" onClick={openCreateModal}>+ New Application</button>
        </div>
        <div className="filters-bar">
          <div className="filter-group">
            <label>Search</label>
            <input type="text" className="input" placeholder="Application number..." onChange={e => handleSearch(e.target.value)} />
          </div>
          <div className="filter-group">
            <label>Loan Type</label>
            <select className="input" onChange={e => handleLoanTypeFilter(e.target.value)}>
              <option value="all">All</option>
              {LOAN_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div className="filter-group">
            <label>Status</label>
            <select className="input" value={filters.status || 'all'} onChange={e => handleStatusFilter(e.target.value)}>
              <option value="all">All</option>
              {LOAN_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
            </select>
          </div>
        </div>
        {error && <div className="error-message">{error}</div>}
        {loading ? (
          <div className="loading"><div className="spinner"></div>Loading...</div>
        ) : (
          <>
            <DataTable data={applications} columns={columns} keyField="id" actions={row => (
              <>
                <button className="btn btn-sm btn-secondary" onClick={() => navigate(`/loan-applications/${row.id}`)}>👁</button>
                {row.status === 'draft' && <button className="btn btn-sm btn-secondary" onClick={() => openEditModal(row)}>✏️</button>}
                {row.status === 'draft' && <button className="btn btn-sm btn-danger" onClick={() => handleDelete(row.id)}>🗑</button>}
              </>
            )} />
            <div className="pagination">
              <div className="pagination-info">Showing {applications.length} of {total}</div>
              <div className="pagination-controls">
                <button className="btn btn-sm btn-secondary" disabled={page === 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
                <button className="btn btn-sm btn-secondary" disabled={applications.length < 20} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{editingApp ? 'Edit Application' : 'New Application'}</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              {!editingApp && (
                <div className="form-group">
                  <label>Customer <span className="required">*</span></label>
                  <select className="input" value={form.customer_id} onChange={e => setForm(f => ({ ...f, customer_id: e.target.value }))}>
                    <option value="">Select customer...</option>
                    {customers.map(c => <option key={c.id} value={c.id}>{c.full_name} ({c.email})</option>)}
                  </select>
                </div>
              )}
              <div className="form-row">
                <div className="form-group">
                  <label>Loan Type <span className="required">*</span></label>
                  <select className="input" value={form.loan_type} onChange={e => setForm(f => ({ ...f, loan_type: e.target.value as LoanApplicationCreate['loan_type'] }))} disabled={!!editingApp}>
                    {LOAN_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>Amount <span className="required">*</span></label>
                  <input type="number" className="input" value={form.amount_requested || ''} onChange={e => setForm(f => ({ ...f, amount_requested: Number(e.target.value) }))} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Tenure (months) <span className="required">*</span></label>
                  <input type="number" className="input" value={form.tenure_months} onChange={e => setForm(f => ({ ...f, tenure_months: Number(e.target.value) }))} />
                </div>
                {form.loan_type === 'home' && (
                  <div className="form-group">
                    <label>Collateral Value</label>
                    <input type="number" className="input" value={form.collateral_value || ''} onChange={e => setForm(f => ({ ...f, collateral_value: e.target.value ? Number(e.target.value) : null }))} />
                  </div>
                )}
                {form.loan_type === 'auto' && (
                  <div className="form-group">
                    <label>Vehicle Age (years)</label>
                    <input type="number" className="input" value={form.vehicle_age_years || ''} onChange={e => setForm(f => ({ ...f, vehicle_age_years: e.target.value ? Number(e.target.value) : null }))} />
                  </div>
                )}
                {form.loan_type === 'sme' && (
                  <div className="form-group">
                    <label>Business Age (years)</label>
                    <input type="number" className="input" value={form.business_age_years || ''} onChange={e => setForm(f => ({ ...f, business_age_years: e.target.value ? Number(e.target.value) : null }))} />
                  </div>
                )}
              </div>
              <div className="form-group">
                <label>Purpose <span className="required">*</span></label>
                <textarea className="input" value={form.purpose} onChange={e => setForm(f => ({ ...f, purpose: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit}>{editingApp ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}