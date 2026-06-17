import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_loan_applications, create_loan_application, update_loan_application, delete_loan_application, list_customers } from '../api-client';
import type { LoanApplicationResponse, LoanApplicationCreate, LoanApplicationUpdate, LoanApplicationListParams, CustomerResponse, LoanType, ApplicationStatus } from '../types';
import { LOAN_TYPE_OPTIONS, APPLICATION_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}
function formatCurrency(amount: number): string {
  if (amount >= 10000000) return `₹${(amount / 10000000).toFixed(2)} Cr`;
  if (amount >= 100000) return `₹${(amount / 100000).toFixed(2)} L`;
  return `₹${amount.toLocaleString('en-IN')}`;
}
export default function LoanApplicationsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [applications, setApplications] = useState<LoanApplicationResponse[]>([]);
  const [customers, setCustomers] = useState<CustomerResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<LoanApplicationListParams>({ status: searchParams.get('status') as ApplicationStatus || undefined });
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingApp, setEditingApp] = useState<LoanApplicationResponse | null>(null);
  const [createForm, setCreateForm] = useState<LoanApplicationCreate>({ customer_id: '', loan_type: 'personal', requested_amount: 0, tenure_months: 12, purpose: '' });
  const [editForm, setEditForm] = useState<LoanApplicationUpdate>({});
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (p: number = page) => {
    setLoading(true);
    try {
      const res = await list_loan_applications({ ...filters, page: p, page_size: 20 });
      setApplications(res.items);
      setTotalPages(res.total_pages);
      setTotal(res.total);
      setPage(res.page);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    const loadCustomers = async () => {
      try {
        const res = await list_customers({ page_size: 100 });
        setCustomers(res.items);
      } catch (e) {
        console.error(e);
      }
    };
    loadCustomers();
  }, []);
  useEffect(() => { loadData(1); }, [filters]);
  const handleSearch = (val: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => setFilters(f => ({ ...f, search: val || undefined })), 300));
  };
  const handleCreate = async () => {
    try {
      await create_loan_application(createForm);
      setShowCreateModal(false);
      setCreateForm({ customer_id: '', loan_type: 'personal', requested_amount: 0, tenure_months: 12, purpose: '' });
      setToast('Application created successfully');
      loadData(1);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleEdit = async () => {
    if (!editingApp) return;
    try {
      await update_loan_application(editingApp.id, editForm);
      setShowEditModal(false);
      setEditingApp(null);
      setToast('Application updated successfully');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this application?')) return;
    try {
      await delete_loan_application(id);
      setToast('Application deleted successfully');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openEdit = (a: LoanApplicationResponse) => {
    setEditingApp(a);
    setEditForm({ requested_amount: a.requested_amount, tenure_months: a.tenure_months, purpose: a.purpose, collateral_details: a.collateral_details });
    setShowEditModal(true);
  };
  const columns: Column<LoanApplicationResponse>[] = [
    { key: 'application_number', header: 'App #' },
    { key: 'customer_name', header: 'Customer' },
    { key: 'loan_type', header: 'Type', render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'requested_amount', header: 'Amount', render: (v) => formatCurrency(Number(v)) },
    { key: 'tenure_months', header: 'Tenure', render: (v) => `${v} months` },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill pill-${v}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'created_at', header: 'Created', render: (v) => formatDate(String(v)) },
  ];
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Loan Applications</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ New Application</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input type="text" className="filter-input" placeholder="Application number..." onChange={e => handleSearch(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Loan Type</label>
          <select className="filter-select" onChange={e => setFilters(f => ({ ...f, loan_type: e.target.value as LoanType || undefined }))}>
            <option value="">All</option>
            {LOAN_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as ApplicationStatus || undefined }))}>
            <option value="">All</option>
            {APPLICATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
      </div>
      {error && <div className="error">{error}</div>}
      {loading ? <div className="loading">Loading...</div> : (
        <>
          <DataTable data={applications} columns={columns} actions={(row) => (
            <div className="actions">
              <button className="action-btn" onClick={() => navigate(`/applications/${row.id}`)} title="View">👁️</button>
              <button className="action-btn" onClick={() => openEdit(row)} title="Edit">✏️</button>
              <button className="action-btn danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
            </div>
          )} />
          <div className="pagination">
            <span className="pagination-info">Showing {applications.length} of {total} applications</span>
            <div className="pagination-buttons">
              <button className="btn btn-secondary btn-sm" onClick={() => loadData(page - 1)} disabled={page <= 1}>Previous</button>
              <span style={{ padding: '0 0.5rem' }}>Page {page} of {totalPages}</span>
              <button className="btn btn-secondary btn-sm" onClick={() => loadData(page + 1)} disabled={page >= totalPages}>Next</button>
            </div>
          </div>
        </>
      )}
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">New Loan Application</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Customer</label>
                <select className="form-select" value={createForm.customer_id} onChange={e => setCreateForm(f => ({ ...f, customer_id: e.target.value }))}>
                  <option value="">Select customer...</option>
                  {customers.map(c => <option key={c.id} value={c.id}>{c.full_name} ({c.customer_number})</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Loan Type</label>
                <select className="form-select" value={createForm.loan_type} onChange={e => setCreateForm(f => ({ ...f, loan_type: e.target.value as LoanType }))}>
                  {LOAN_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Requested Amount (₹)</label>
                <input type="number" className="form-input" value={createForm.requested_amount || ''} onChange={e => setCreateForm(f => ({ ...f, requested_amount: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Tenure (months)</label>
                <input type="number" className="form-input" value={createForm.tenure_months} onChange={e => setCreateForm(f => ({ ...f, tenure_months: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Purpose</label>
                <textarea className="form-textarea" value={createForm.purpose} onChange={e => setCreateForm(f => ({ ...f, purpose: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Collateral Details</label>
                <textarea className="form-textarea" value={createForm.collateral_details || ''} onChange={e => setCreateForm(f => ({ ...f, collateral_details: e.target.value || null }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate}>Submit</button>
            </div>
          </div>
        </div>
      )}
      {showEditModal && editingApp && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Application</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Requested Amount (₹)</label>
                <input type="number" className="form-input" value={editForm.requested_amount || ''} onChange={e => setEditForm(f => ({ ...f, requested_amount: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Tenure (months)</label>
                <input type="number" className="form-input" value={editForm.tenure_months || ''} onChange={e => setEditForm(f => ({ ...f, tenure_months: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Purpose</label>
                <textarea className="form-textarea" value={editForm.purpose || ''} onChange={e => setEditForm(f => ({ ...f, purpose: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Collateral Details</label>
                <textarea className="form-textarea" value={editForm.collateral_details || ''} onChange={e => setEditForm(f => ({ ...f, collateral_details: e.target.value || null }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit}>Save</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}