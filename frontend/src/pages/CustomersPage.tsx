import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_customers, create_customer, update_customer, delete_customer } from '../api-client';
import type { CustomerResponse, CustomerCreate, CustomerUpdate, CustomerListParams } from '../types';
import { KYC_STATUS_OPTIONS, EMPLOYMENT_TYPE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function CustomersPage() {
  const navigate = useNavigate();
  const [customers, setCustomers] = useState<CustomerResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<CustomerListParams>({ page: 1, page_size: 20 });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [showModal, setShowModal] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<CustomerResponse | null>(null);
  const [form, setForm] = useState<CustomerCreate>({ full_name: '', email: '', phone: '', date_of_birth: '', pan_number: '', address: '' });
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (params: CustomerListParams) => {
    setLoading(true);
    try {
      const res = await list_customers(params);
      setCustomers(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleSearch = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    setSearchDebounce(setTimeout(() => setFilters({ ...filters, search: value, page: 1 }), 300));
  };
  const handleCreate = () => {
    setEditingCustomer(null);
    setForm({ full_name: '', email: '', phone: '', date_of_birth: '', pan_number: '', address: '' });
    setShowModal(true);
  };
  const handleEdit = (customer: CustomerResponse) => {
    setEditingCustomer(customer);
    setForm({ full_name: customer.full_name, email: customer.email, phone: customer.phone, date_of_birth: customer.date_of_birth, pan_number: customer.pan_number, address: customer.address, aadhaar_number: customer.aadhaar_number, city: customer.city, state: customer.state, pincode: customer.pincode, employment_type: customer.employment_type, annual_income: customer.annual_income });
    setShowModal(true);
  };
  const handleDelete = async (customer: CustomerResponse) => {
    if (!window.confirm(`Are you sure you want to delete ${customer.full_name}?`)) return;
    try {
      await delete_customer(customer.id);
      setToast('Customer deleted successfully');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingCustomer) {
        const updateData: CustomerUpdate = { full_name: form.full_name, email: form.email, phone: form.phone, address: form.address, city: form.city || undefined, state: form.state || undefined, pincode: form.pincode || undefined, employment_type: form.employment_type || undefined, annual_income: form.annual_income || undefined };
        await update_customer(editingCustomer.id, updateData);
        setToast('Customer updated successfully');
      } else {
        await create_customer(form);
        setToast('Customer created successfully');
      }
      setShowModal(false);
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const columns: Column<CustomerResponse>[] = [
    { key: 'customer_number', header: 'Customer #' },
    { key: 'full_name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'phone', header: 'Phone' },
    { key: 'kyc_status', header: 'KYC Status', render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'credit_score', header: 'Credit Score', render: (v) => v ?? '-' },
    { key: 'created_at', header: 'Created', render: (v) => new Date(String(v)).toLocaleDateString() },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Customers</h1>
        <button className="btn btn-primary" onClick={handleCreate}>+ Add Customer</button>
      </div>
      <div className="card">
        <div className="filters">
          <input type="text" className="filter-input" placeholder="Search by name, email, phone..." onChange={(e) => handleSearch(e.target.value)} />
          <select className="filter-select" value={filters.kyc_status || ''} onChange={(e) => setFilters({ ...filters, kyc_status: e.target.value as CustomerListParams['kyc_status'] || undefined, page: 1 })}>
            <option value="">All KYC Status</option>
            {KYC_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        {loading ? <div className="loading">Loading...</div> : error ? <div className="error">{error}</div> : customers.length === 0 ? (
          <div className="empty-state">
            <p>No customers found.</p>
            <button className="btn btn-primary" onClick={handleCreate}>Add Customer</button>
          </div>
        ) : (
          <>
            <DataTable<CustomerResponse> data={customers} columns={columns} onRowClick={(row) => navigate(`/customers/${row.id}`)} actions={(row) => (
              <div className="actions">
                <button className="icon-btn" onClick={() => handleEdit(row)} title="Edit">✏️</button>
                <button className="icon-btn danger" onClick={() => handleDelete(row)} title="Delete">🗑️</button>
              </div>
            )} />
            <div className="pagination">
              <div className="pagination-info">Showing {customers.length} of {total} customers</div>
              <div className="pagination-buttons">
                <button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Previous</button>
                <span style={{ padding: '0 1rem', lineHeight: '32px' }}>Page {filters.page} of {totalPages}</span>
                <button className="btn btn-secondary btn-sm" disabled={filters.page === totalPages} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingCustomer ? 'Edit Customer' : 'Add Customer'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Full Name <span className="required">*</span></label>
                    <input type="text" className="form-input" required value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Email <span className="required">*</span></label>
                    <input type="email" className="form-input" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Phone <span className="required">*</span></label>
                    <input type="tel" className="form-input" required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Date of Birth <span className="required">*</span></label>
                    <input type="date" className="form-input" required value={form.date_of_birth} onChange={(e) => setForm({ ...form, date_of_birth: e.target.value })} />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">PAN Number <span className="required">*</span></label>
                    <input type="text" className="form-input" required maxLength={10} value={form.pan_number} onChange={(e) => setForm({ ...form, pan_number: e.target.value.toUpperCase() })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Aadhaar Number</label>
                    <input type="text" className="form-input" maxLength={12} value={form.aadhaar_number || ''} onChange={(e) => setForm({ ...form, aadhaar_number: e.target.value })} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Address <span className="required">*</span></label>
                  <textarea className="form-textarea" required value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">City</label>
                    <input type="text" className="form-input" value={form.city || ''} onChange={(e) => setForm({ ...form, city: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">State</label>
                    <input type="text" className="form-input" value={form.state || ''} onChange={(e) => setForm({ ...form, state: e.target.value })} />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Pincode</label>
                    <input type="text" className="form-input" maxLength={10} value={form.pincode || ''} onChange={(e) => setForm({ ...form, pincode: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Employment Type</label>
                    <select className="form-select" value={form.employment_type || ''} onChange={(e) => setForm({ ...form, employment_type: e.target.value as CustomerCreate['employment_type'] || null })}>
                      <option value="">Select...</option>
                      {EMPLOYMENT_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
                    </select>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Annual Income</label>
                  <input type="number" className="form-input" min={0} value={form.annual_income || ''} onChange={(e) => setForm({ ...form, annual_income: e.target.value ? Number(e.target.value) : null })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">{editingCustomer ? 'Update' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}