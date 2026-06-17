import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_customers, create_customer, update_customer, delete_customer } from '../api-client';
import type { CustomerResponse, CustomerCreate, CustomerUpdate, CustomerListParams } from '../types';
import { KYC_STATUS_OPTIONS, EMPLOYMENT_TYPE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function CustomersPage() {
  const navigate = useNavigate();
  const [customers, setCustomers] = useState<CustomerResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<CustomerListParams>({ page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<CustomerResponse | null>(null);
  const [form, setForm] = useState<CustomerCreate>({ full_name: '', email: '', phone: '', pan_number: '', date_of_birth: '' });
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (params: CustomerListParams) => {
    setLoading(true);
    try {
      const res = await list_customers(params);
      setCustomers(res.items);
      setTotal(res.total);
      setPage(res.page);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleSearchChange = (value: string) => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => { setFilters((f) => ({ ...f, search: value || undefined, page: 1 })); }, 300);
    setDebounceTimer(timer);
  };
  const handleCreate = async () => {
    try {
      await create_customer(form);
      setShowModal(false);
      setForm({ full_name: '', email: '', phone: '', pan_number: '', date_of_birth: '' });
      setToast('Customer created successfully');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const handleUpdate = async () => {
    if (!editItem) return;
    const updateData: CustomerUpdate = { full_name: form.full_name, email: form.email, phone: form.phone, address: form.address, city: form.city, state: form.state, pincode: form.pincode, annual_income: form.annual_income, employment_type: form.employment_type };
    try {
      await update_customer(editItem.id, updateData);
      setEditItem(null);
      setShowModal(false);
      setToast('Customer updated successfully');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this customer?')) return;
    try {
      await delete_customer(id);
      setToast('Customer deleted successfully');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const handleKycChange = async (customer: CustomerResponse, newStatus: typeof KYC_STATUS_OPTIONS[number]) => {
    try {
      await update_customer(customer.id, { kyc_status: newStatus });
      setToast('KYC status updated');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const openCreate = () => {
    setEditItem(null);
    setForm({ full_name: '', email: '', phone: '', pan_number: '', date_of_birth: '' });
    setShowModal(true);
  };
  const openEdit = (c: CustomerResponse) => {
    setEditItem(c);
    setForm({ full_name: c.full_name, email: c.email, phone: c.phone, pan_number: c.pan_number, date_of_birth: c.date_of_birth, address: c.address || undefined, city: c.city || undefined, state: c.state || undefined, pincode: c.pincode || undefined, annual_income: c.annual_income || undefined, employment_type: c.employment_type || undefined });
    setShowModal(true);
  };
  const formatDate = (d: string) => new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  const getKycPillClass = (status: string) => {
    switch (status) {
      case 'verified': return 'pill pill-green';
      case 'rejected': return 'pill pill-red';
      default: return 'pill pill-yellow';
    }
  };
  const columns: Column<CustomerResponse>[] = [
    { key: 'customer_number', header: 'Customer #' },
    { key: 'full_name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'phone', header: 'Phone' },
    { key: 'kyc_status', header: 'KYC Status', render: (_, row) => (
      <select className={getKycPillClass(row.kyc_status)} value={row.kyc_status} onChange={(e) => handleKycChange(row, e.target.value as typeof KYC_STATUS_OPTIONS[number])} onClick={(e) => e.stopPropagation()} style={{ border: 'none', cursor: 'pointer', background: 'inherit' }}>
        {KYC_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
      </select>
    )},
    { key: 'created_at', header: 'Created', render: (v) => formatDate(v as string) },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Customers</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Customer</button>
      </div>
      {error && <div className="error-message">{error}</div>}
      <div className="filters-bar">
        <input type="text" className="filter-input" placeholder="Search name, email, phone..." onChange={(e) => handleSearchChange(e.target.value)} />
        <select className="filter-select" value={filters.kyc_status || ''} onChange={(e) => setFilters((f) => ({ ...f, kyc_status: e.target.value as typeof KYC_STATUS_OPTIONS[number] || undefined, page: 1 }))}>
          <option value="">All KYC Status</option>
          {KYC_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : (
          <DataTable
            data={customers}
            columns={columns}
            onRowClick={(row) => navigate(`/customers/${row.id}`)}
            actions={(row) => (
              <>
                <button className="btn-icon" onClick={() => navigate(`/customers/${row.id}`)}>👁</button>
                <button className="btn-icon" onClick={() => openEdit(row)}>✏️</button>
                <button className="btn-icon" onClick={() => handleDelete(row.id)}>🗑️</button>
              </>
            )}
          />
        )}
        {!loading && (
          <div className="pagination">
            <div className="pagination-info">Showing {customers.length} of {total} customers</div>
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
              <h2 className="modal-title">{editItem ? 'Edit Customer' : 'Add Customer'}</h2>
              <button className="btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Full Name <span className="required">*</span></label>
                <input className="form-input" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Email <span className="required">*</span></label>
                <input type="email" className="form-input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Phone <span className="required">*</span></label>
                <input className="form-input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">PAN Number <span className="required">*</span></label>
                <input className="form-input" value={form.pan_number} onChange={(e) => setForm({ ...form, pan_number: e.target.value })} disabled={!!editItem} />
              </div>
              <div className="form-group">
                <label className="form-label">Date of Birth <span className="required">*</span></label>
                <input type="date" className="form-input" value={form.date_of_birth} onChange={(e) => setForm({ ...form, date_of_birth: e.target.value })} disabled={!!editItem} />
              </div>
              <div className="form-group">
                <label className="form-label">Address</label>
                <input className="form-input" value={form.address || ''} onChange={(e) => setForm({ ...form, address: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">City</label>
                <input className="form-input" value={form.city || ''} onChange={(e) => setForm({ ...form, city: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">State</label>
                <input className="form-input" value={form.state || ''} onChange={(e) => setForm({ ...form, state: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Pincode</label>
                <input className="form-input" value={form.pincode || ''} onChange={(e) => setForm({ ...form, pincode: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Annual Income</label>
                <input type="number" className="form-input" value={form.annual_income || ''} onChange={(e) => setForm({ ...form, annual_income: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Employment Type</label>
                <select className="form-select" value={form.employment_type || ''} onChange={(e) => setForm({ ...form, employment_type: e.target.value as typeof EMPLOYMENT_TYPE_OPTIONS[number] || undefined })}>
                  <option value="">Select...</option>
                  {EMPLOYMENT_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
                </select>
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