import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_customers, create_customer, update_customer, delete_customer } from '../api-client';
import type { CustomerResponse, CustomerCreateRequest, CustomerUpdateRequest, CustomerListParams } from '../types';
import { CUSTOMER_STATUS_OPTIONS, EMPLOYMENT_STATUS_OPTIONS, CONTACT_METHOD_OPTIONS } from '../types';
export default function CustomersPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [customers, setCustomers] = useState<CustomerResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<CustomerListParams>({
    search: '',
    status: (searchParams.get('status') as CustomerListParams['status']) || undefined,
    page: 1,
    page_size: 20
  });
  const [showModal, setShowModal] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<CustomerResponse | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [form, setForm] = useState<CustomerCreateRequest>({
    full_name: '',
    email: '',
    phone: '',
    date_of_birth: '',
    ssn_last_four: '',
    address_line1: '',
    address_line2: '',
    city: '',
    state: '',
    zip_code: '',
    country: 'USA',
    employer_name: '',
    employment_status: 'employed',
    annual_income: undefined,
    preferred_contact_method: 'email'
  });
  const loadCustomers = async (params: CustomerListParams) => {
    setLoading(true);
    try {
      const res = await list_customers(params);
      setCustomers(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadCustomers(filters);
  }, [filters]);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const handleSearchChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const timeout = setTimeout(() => {
      setFilters(f => ({ ...f, search: value, page: 1 }));
    }, 300);
    setDebounce(timeout);
  };
  const handleCreate = async () => {
    try {
      await create_customer(form);
      showToast('Customer created successfully', 'success');
      setShowModal(false);
      resetForm();
      loadCustomers(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleUpdate = async () => {
    if (!editingCustomer) return;
    try {
      const updateData: CustomerUpdateRequest = { ...form };
      await update_customer(editingCustomer.id, updateData);
      showToast('Customer updated successfully', 'success');
      setShowModal(false);
      setEditingCustomer(null);
      resetForm();
      loadCustomers(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this customer?')) return;
    try {
      await delete_customer(id);
      showToast('Customer deleted successfully', 'success');
      loadCustomers(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleStatusChange = async (customer: CustomerResponse, newStatus: CustomerResponse['status']) => {
    try {
      await update_customer(customer.id, { status: newStatus });
      showToast('Status updated', 'success');
      loadCustomers(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const openEditModal = (customer: CustomerResponse) => {
    setEditingCustomer(customer);
    setForm({
      full_name: customer.full_name,
      email: customer.email,
      phone: customer.phone,
      date_of_birth: customer.date_of_birth,
      ssn_last_four: customer.ssn_last_four || '',
      address_line1: customer.address_line1,
      address_line2: customer.address_line2 || '',
      city: customer.city,
      state: customer.state,
      zip_code: customer.zip_code,
      country: customer.country,
      employer_name: customer.employer_name || '',
      employment_status: customer.employment_status,
      annual_income: customer.annual_income || undefined,
      preferred_contact_method: customer.preferred_contact_method
    });
    setShowModal(true);
  };
  const resetForm = () => {
    setForm({
      full_name: '',
      email: '',
      phone: '',
      date_of_birth: '',
      ssn_last_four: '',
      address_line1: '',
      address_line2: '',
      city: '',
      state: '',
      zip_code: '',
      country: 'USA',
      employer_name: '',
      employment_status: 'employed',
      annual_income: undefined,
      preferred_contact_method: 'email'
    });
  };
  const columns: Column<CustomerResponse>[] = [
    { key: 'customer_number', header: 'Customer #' },
    { key: 'full_name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'phone', header: 'Phone' },
    { key: 'status', header: 'Status', render: (_, row) => (
      <select
        className={`pill pill-${row.status}`}
        value={row.status}
        onChange={e => handleStatusChange(row, e.target.value as CustomerResponse['status'])}
        onClick={e => e.stopPropagation()}
        style={{ border: 'none', cursor: 'pointer', background: 'inherit' }}
      >
        {CUSTOMER_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
      </select>
    )},
    { key: 'created_at', header: 'Created', render: (v) => new Date(String(v)).toLocaleDateString() }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Customers</h1>
        <button className="btn btn-primary" onClick={() => { resetForm(); setEditingCustomer(null); setShowModal(true); }}>
          + New Customer
        </button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input
            type="text"
            className="filter-input"
            placeholder="Name or email..."
            onChange={e => handleSearchChange(e.target.value)}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="filter-select"
            value={filters.status || ''}
            onChange={e => setFilters(f => ({ ...f, status: e.target.value as CustomerListParams['status'] || undefined, page: 1 }))}
          >
            <option value="">All</option>
            {CUSTOMER_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>
      <DataTable
        data={customers}
        columns={columns}
        loading={loading}
        onRowClick={row => navigate(`/customers/${row.id}`)}
        emptyMessage="No customers found"
        actions={row => (
          <div className="table-actions">
            <button className="icon-btn" onClick={() => openEditModal(row)} title="Edit">✏️</button>
            <button className="icon-btn danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
          </div>
        )}
      />
      {totalPages > 1 && (
        <div className="pagination">
          <span className="pagination-info">Showing {customers.length} of {total}</span>
          <div className="pagination-buttons">
            <button className="btn btn-secondary btn-sm" disabled={page <= 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
            <span style={{ padding: '0 1rem' }}>Page {page} of {totalPages}</span>
            <button className="btn btn-secondary btn-sm" disabled={page >= totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
          </div>
        </div>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingCustomer ? 'Edit Customer' : 'New Customer'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Full Name <span className="required">*</span></label>
                  <input className="form-input" value={form.full_name} onChange={e => setForm(f => ({ ...f, full_name: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Email <span className="required">*</span></label>
                  <input className="form-input" type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone <span className="required">*</span></label>
                  <input className="form-input" value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Date of Birth <span className="required">*</span></label>
                  <input className="form-input" type="date" value={form.date_of_birth} onChange={e => setForm(f => ({ ...f, date_of_birth: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">SSN (Last 4)</label>
                  <input className="form-input" maxLength={4} value={form.ssn_last_four || ''} onChange={e => setForm(f => ({ ...f, ssn_last_four: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Address Line 1 <span className="required">*</span></label>
                  <input className="form-input" value={form.address_line1} onChange={e => setForm(f => ({ ...f, address_line1: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Address Line 2</label>
                  <input className="form-input" value={form.address_line2 || ''} onChange={e => setForm(f => ({ ...f, address_line2: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">City <span className="required">*</span></label>
                  <input className="form-input" value={form.city} onChange={e => setForm(f => ({ ...f, city: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">State <span className="required">*</span></label>
                  <input className="form-input" value={form.state} onChange={e => setForm(f => ({ ...f, state: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Zip Code <span className="required">*</span></label>
                  <input className="form-input" value={form.zip_code} onChange={e => setForm(f => ({ ...f, zip_code: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Country <span className="required">*</span></label>
                  <input className="form-input" value={form.country} onChange={e => setForm(f => ({ ...f, country: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Employer Name</label>
                  <input className="form-input" value={form.employer_name || ''} onChange={e => setForm(f => ({ ...f, employer_name: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Employment Status</label>
                  <select className="form-select" value={form.employment_status} onChange={e => setForm(f => ({ ...f, employment_status: e.target.value as CustomerCreateRequest['employment_status'] }))}>
                    {EMPLOYMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Annual Income</label>
                  <input className="form-input" type="number" value={form.annual_income ?? ''} onChange={e => setForm(f => ({ ...f, annual_income: e.target.value ? Number(e.target.value) : undefined }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Preferred Contact</label>
                  <select className="form-select" value={form.preferred_contact_method} onChange={e => setForm(f => ({ ...f, preferred_contact_method: e.target.value as CustomerCreateRequest['preferred_contact_method'] }))}>
                    {CONTACT_METHOD_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={editingCustomer ? handleUpdate : handleCreate}>
                {editingCustomer ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}