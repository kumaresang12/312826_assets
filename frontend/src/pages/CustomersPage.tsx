import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_customers, create_customer, update_customer, delete_customer } from '../api-client';
import type { CustomerResponse, CustomerCreate, CustomerUpdate, CustomerListParams, KycStatus, EmploymentType } from '../types';
import { KYC_STATUS_OPTIONS, EMPLOYMENT_TYPE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}
export default function CustomersPage() {
  const navigate = useNavigate();
  const [customers, setCustomers] = useState<CustomerResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<CustomerListParams>({});
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<CustomerResponse | null>(null);
  const [createForm, setCreateForm] = useState<CustomerCreate>({ full_name: '', email: '', phone: '', date_of_birth: '', pan_number: '', address: '' });
  const [editForm, setEditForm] = useState<CustomerUpdate>({});
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (p: number = page) => {
    setLoading(true);
    try {
      const res = await list_customers({ ...filters, page: p, page_size: 20 });
      setCustomers(res.items);
      setTotalPages(res.total_pages);
      setTotal(res.total);
      setPage(res.page);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(1); }, [filters]);
  const handleSearch = (val: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => setFilters(f => ({ ...f, search: val || undefined })), 300));
  };
  const handleCreate = async () => {
    try {
      await create_customer(createForm);
      setShowCreateModal(false);
      setCreateForm({ full_name: '', email: '', phone: '', date_of_birth: '', pan_number: '', address: '' });
      setToast('Customer created successfully');
      loadData(1);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleEdit = async () => {
    if (!editingCustomer) return;
    try {
      await update_customer(editingCustomer.id, editForm);
      setShowEditModal(false);
      setEditingCustomer(null);
      setToast('Customer updated successfully');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this customer?')) return;
    try {
      await delete_customer(id);
      setToast('Customer deleted successfully');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openEdit = (c: CustomerResponse) => {
    setEditingCustomer(c);
    setEditForm({ full_name: c.full_name, email: c.email, phone: c.phone, address: c.address, employment_type: c.employment_type, annual_income: c.annual_income, kyc_status: c.kyc_status });
    setShowEditModal(true);
  };
  const columns: Column<CustomerResponse>[] = [
    { key: 'customer_number', header: 'ID' },
    { key: 'full_name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'phone', header: 'Phone' },
    { key: 'employment_type', header: 'Employment', render: (v) => v ? String(v).replace('_', ' ') : '-' },
    { key: 'kyc_status', header: 'KYC Status', render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'created_at', header: 'Created', render: (v) => formatDate(String(v)) },
  ];
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Customers</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ Add Customer</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input type="text" className="filter-input" placeholder="Name, email, phone..." onChange={e => handleSearch(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">KYC Status</label>
          <select className="filter-select" onChange={e => setFilters(f => ({ ...f, kyc_status: e.target.value as KycStatus || undefined }))}>
            <option value="">All</option>
            {KYC_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>
      {error && <div className="error">{error}</div>}
      {loading ? <div className="loading">Loading...</div> : (
        <>
          <DataTable data={customers} columns={columns} actions={(row) => (
            <div className="actions">
              <button className="action-btn" onClick={() => navigate(`/customers/${row.id}`)} title="View">👁️</button>
              <button className="action-btn" onClick={() => openEdit(row)} title="Edit">✏️</button>
              <button className="action-btn danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
            </div>
          )} />
          <div className="pagination">
            <span className="pagination-info">Showing {customers.length} of {total} customers</span>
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
              <h2 className="modal-title">Add Customer</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Full Name</label>
                <input type="text" className="form-input" value={createForm.full_name} onChange={e => setCreateForm(f => ({ ...f, full_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Email</label>
                <input type="email" className="form-input" value={createForm.email} onChange={e => setCreateForm(f => ({ ...f, email: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Phone</label>
                <input type="text" className="form-input" value={createForm.phone} onChange={e => setCreateForm(f => ({ ...f, phone: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Date of Birth</label>
                <input type="date" className="form-input" value={createForm.date_of_birth} onChange={e => setCreateForm(f => ({ ...f, date_of_birth: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">PAN Number</label>
                <input type="text" className="form-input" value={createForm.pan_number} onChange={e => setCreateForm(f => ({ ...f, pan_number: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Address</label>
                <textarea className="form-textarea" value={createForm.address} onChange={e => setCreateForm(f => ({ ...f, address: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Employment Type</label>
                <select className="form-select" value={createForm.employment_type || ''} onChange={e => setCreateForm(f => ({ ...f, employment_type: e.target.value as EmploymentType || undefined }))}>
                  <option value="">Select...</option>
                  {EMPLOYMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Annual Income</label>
                <input type="number" className="form-input" value={createForm.annual_income || ''} onChange={e => setCreateForm(f => ({ ...f, annual_income: e.target.value ? Number(e.target.value) : undefined }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate}>Create</button>
            </div>
          </div>
        </div>
      )}
      {showEditModal && editingCustomer && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Customer</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Full Name</label>
                <input type="text" className="form-input" value={editForm.full_name || ''} onChange={e => setEditForm(f => ({ ...f, full_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Email</label>
                <input type="email" className="form-input" value={editForm.email || ''} onChange={e => setEditForm(f => ({ ...f, email: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Phone</label>
                <input type="text" className="form-input" value={editForm.phone || ''} onChange={e => setEditForm(f => ({ ...f, phone: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Address</label>
                <textarea className="form-textarea" value={editForm.address || ''} onChange={e => setEditForm(f => ({ ...f, address: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Employment Type</label>
                <select className="form-select" value={editForm.employment_type || ''} onChange={e => setEditForm(f => ({ ...f, employment_type: e.target.value as EmploymentType || undefined }))}>
                  <option value="">Select...</option>
                  {EMPLOYMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Annual Income</label>
                <input type="number" className="form-input" value={editForm.annual_income || ''} onChange={e => setEditForm(f => ({ ...f, annual_income: e.target.value ? Number(e.target.value) : undefined }))} />
              </div>
              <div className="form-group">
                <label className="form-label">KYC Status</label>
                <select className="form-select" value={editForm.kyc_status || ''} onChange={e => setEditForm(f => ({ ...f, kyc_status: e.target.value as KycStatus || undefined }))}>
                  <option value="">Select...</option>
                  {KYC_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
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