import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_loan_applications, create_loan_application, update_loan_application, delete_loan_application, list_customers } from '../api-client';
import type { LoanApplicationResponse, LoanApplicationCreate, LoanApplicationUpdate, LoanApplicationListParams, CustomerResponse } from '../types';
import { LOAN_TYPE_OPTIONS, LOAN_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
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
  const initialStatus = searchParams.get('status') as typeof LOAN_STATUS_OPTIONS[number] | null;
  const [filters, setFilters] = useState<LoanApplicationListParams>({ page: 1, page_size: 20, status: initialStatus || undefined });
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<LoanApplicationResponse | null>(null);
  const [form, setForm] = useState<LoanApplicationCreate>({ customer_id: '', loan_type: 'personal', requested_amount: 0, tenure_months: 12, purpose: '' });
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (params: LoanApplicationListParams) => {
    setLoading(true);
    try {
      const res = await list_loan_applications(params);
      setApplications(res.items);
      setTotal(res.total);
      setPage(res.page);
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
  useEffect(() => { loadData(filters); loadCustomers(); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleSearchChange = (value: string) => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => { setFilters((f) => ({ ...f, search: value || undefined, page: 1 })); }, 300);
    setDebounceTimer(timer);
  };
  const handleCreate = async () => {
    try {
      await create_loan_application(form);
      setShowModal(false);
      setForm({ customer_id: '', loan_type: 'personal', requested_amount: 0, tenure_months: 12, purpose: '' });
      setToast('Application created successfully');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const handleUpdate = async () => {
    if (!editItem) return;
    const updateData: LoanApplicationUpdate = { requested_amount: form.requested_amount, tenure_months: form.tenure_months, purpose: form.purpose, collateral_details: form.collateral_details, notes: form.notes };
    try {
      await update_loan_application(editItem.id, updateData);
      setEditItem(null);
      setShowModal(false);
      setToast('Application updated successfully');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this application?')) return;
    try {
      await delete_loan_application(id);
      setToast('Application deleted successfully');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const openCreate = () => {
    setEditItem(null);
    setForm({ customer_id: customers[0]?.id || '', loan_type: 'personal', requested_amount: 0, tenure_months: 12, purpose: '' });
    setShowModal(true);
  };
  const openEdit = (a: LoanApplicationResponse) => {
    setEditItem(a);
    setForm({ customer_id: a.customer_id, loan_type: a.loan_type, requested_amount: a.requested_amount, tenure_months: a.tenure_months, purpose: a.purpose, collateral_details: a.collateral_details || undefined, notes: a.notes || undefined });
    setShowModal(true);
  };
  const formatCurrency = (amount: number | null) => amount !== null ? `₹${amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}` : '-';
  const formatDate = (d: string) => new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  const getStatusPillClass = (status: string) => {
    switch (status) {
      case 'draft': return 'pill pill-gray';
      case 'submitted': return 'pill pill-blue';
      case 'under_review': return 'pill pill-purple';
      case 'approved': return 'pill pill-green';
      case 'rejected': return 'pill pill-red';
      case 'disbursed': return 'pill pill-teal';
      default: return 'pill pill-gray';
    }
  };
  const getLoanTypePillClass = (type: string) => {
    switch (type) {
      case 'personal': return 'pill pill-blue';
      case 'home': return 'pill pill-green';
      case 'auto': return 'pill pill-orange';
      case 'sme': return 'pill pill-purple';
      default: return 'pill pill-gray';
    }
  };
  const columns: Column<LoanApplicationResponse>[] = [
    { key: 'application_number', header: 'Application #' },
    { key: 'customer_name', header: 'Customer' },
    { key: 'loan_type', header: 'Type', render: (v) => <span className={getLoanTypePillClass(v as string)}>{v as string}</span> },
    { key: 'requested_amount', header: 'Requested', render: (v) => formatCurrency(v as number) },
    { key: 'approved_amount', header: 'Approved', render: (v) => formatCurrency(v as number | null) },
    { key: 'status', header: 'Status', render: (v) => <span className={getStatusPillClass(v as string)}>{(v as string).replace('_', ' ')}</span> },
    { key: 'created_at', header: 'Created', render: (v) => formatDate(v as string) },
  ];
  const canEdit = (a: LoanApplicationResponse) => ['draft', 'submitted'].includes(a.status);
  const canDelete = (a: LoanApplicationResponse) => a.status === 'draft';
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Loan Applications</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ New Application</button>
      </div>
      {error && <div className="error-message">{error}</div>}
      <div className="filters-bar">
        <input type="text" className="filter-input" placeholder="Search application #..." onChange={(e) => handleSearchChange(e.target.value)} />
        <select className="filter-select" value={filters.loan_type || ''} onChange={(e) => setFilters((f) => ({ ...f, loan_type: e.target.value as typeof LOAN_TYPE_OPTIONS[number] || undefined, page: 1 }))}>
          <option value="">All Types</option>
          {LOAN_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
        <select className="filter-select" value={filters.status || ''} onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value as typeof LOAN_STATUS_OPTIONS[number] || undefined, page: 1 }))}>
          <option value="">All Status</option>
          {LOAN_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : (
          <DataTable
            data={applications}
            columns={columns}
            onRowClick={(row) => navigate(`/loan-applications/${row.id}`)}
            actions={(row) => (
              <>
                <button className="btn-icon" onClick={() => navigate(`/loan-applications/${row.id}`)}>👁</button>
                {canEdit(row) && <button className="btn-icon" onClick={() => openEdit(row)}>✏️</button>}
                {canDelete(row) && <button className="btn-icon" onClick={() => handleDelete(row.id)}>🗑️</button>}
              </>
            )}
          />
        )}
        {!loading && (
          <div className="pagination">
            <div className="pagination-info">Showing {applications.length} of {total} applications</div>
            <div className="pagination-buttons">
              <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setFilters((f) => ({ ...f, page: page - 1 }))}>Previous</button>
              <button className="btn btn-secondary btn-sm" disabled={page * 20 >= total} onClick={() => setFilters((f) => ({ ...f, page: page + 1 }))}>Next</button>
            </div>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Application' : 'New Application'}</h2>
              <button className="btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              {!editItem && (
                <div className="form-group">
                  <label className="form-label">Customer <span className="required">*</span></label>
                  <select className="form-select" value={form.customer_id} onChange={(e) => setForm({ ...form, customer_id: e.target.value })}>
                    <option value="">Select customer...</option>
                    {customers.map((c) => <option key={c.id} value={c.id}>{c.full_name} ({c.customer_number})</option>)}
                  </select>
                </div>
              )}
              {!editItem && (
                <div className="form-group">
                  <label className="form-label">Loan Type <span className="required">*</span></label>
                  <select className="form-select" value={form.loan_type} onChange={(e) => setForm({ ...form, loan_type: e.target.value as typeof LOAN_TYPE_OPTIONS[number] })}>
                    {LOAN_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
              )}
              <div className="form-group">
                <label className="form-label">Requested Amount <span className="required">*</span></label>
                <input type="number" className="form-input" value={form.requested_amount || ''} onChange={(e) => setForm({ ...form, requested_amount: Number(e.target.value) })} min={10000} />
              </div>
              <div className="form-group">
                <label className="form-label">Tenure (Months) <span className="required">*</span></label>
                <input type="number" className="form-input" value={form.tenure_months || ''} onChange={(e) => setForm({ ...form, tenure_months: Number(e.target.value) })} min={6} max={360} />
              </div>
              <div className="form-group">
                <label className="form-label">Purpose <span className="required">*</span></label>
                <textarea className="form-textarea" value={form.purpose} onChange={(e) => setForm({ ...form, purpose: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Collateral Details</label>
                <textarea className="form-textarea" value={form.collateral_details || ''} onChange={(e) => setForm({ ...form, collateral_details: e.target.value || undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={form.notes || ''} onChange={(e) => setForm({ ...form, notes: e.target.value || undefined })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={editItem ? handleUpdate : handleCreate}>{editItem ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}