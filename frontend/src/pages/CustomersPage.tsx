import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_customers, create_customer, update_customer, delete_customer } from '../api-client';
import type { CustomerResponse, CustomerCreate, CustomerUpdate, CustomerListParams } from '../types';
import { KYC_STATUS_OPTIONS, EMPLOYMENT_TYPE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
function formatDate(dateStr: string): string {
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-GB');
}
function formatCurrency(amount: number | null): string {
  if (amount === null) return '-';
  return '₹' + amount.toLocaleString('en-IN');
}
function getKycPillClass(status: string): string {
  if (status === 'verified') return 'pill pill-green';
  if (status === 'rejected') return 'pill pill-red';
  return 'pill pill-yellow';
}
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
  const [editingCustomer, setEditingCustomer] = useState<CustomerResponse | null>(null);
  const [form, setForm] = useState<CustomerCreate>({
    full_name: '', email: '', phone: '', date_of_birth: '', pan_number: ''
  });
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadCustomers = async (params: CustomerListParams) => {
    setLoading(true);
    try {
      const data = await get_customers(params);
      setCustomers(data.items);
      setTotal(data.total);
      setPage(data.page);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadCustomers(filters);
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
  const handleKycFilter = (value: string) => {
    setFilters(f => ({ ...f, kyc_status: value === 'all' ? undefined : value as CustomerListParams['kyc_status'], page: 1 }));
  };
  const openCreateModal = () => {
    setEditingCustomer(null);
    setForm({ full_name: '', email: '', phone: '', date_of_birth: '', pan_number: '' });
    setShowModal(true);
  };
  const openEditModal = (customer: CustomerResponse) => {
    setEditingCustomer(customer);
    setForm({
      full_name: customer.full_name,
      email: customer.email,
      phone: customer.phone,
      date_of_birth: customer.date_of_birth,
      pan_number: customer.pan_number,
      aadhaar_number: customer.aadhaar_number,
      address: customer.address,
      city: customer.city,
      state: customer.state,
      pincode: customer.pincode,
      employment_type: customer.employment_type,
      monthly_income: customer.monthly_income
    });
    setShowModal(true);
  };
  const handleSubmit = async () => {
    try {
      if (editingCustomer) {
        const updateData: CustomerUpdate = { ...form };
        await update_customer(editingCustomer.id, updateData);
        setToast('Customer updated successfully');
      } else {
        await create_customer(form);
        setToast('Customer created successfully');
      }
      setShowModal(false);
      loadCustomers(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this customer?')) return;
    try {
      await delete_customer(id);
      setToast('Customer deleted successfully');
      loadCustomers(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleKycStatusChange = async (customer: CustomerResponse, newStatus: string) => {
    try {
      await update_customer(customer.id, { kyc_status: newStatus as CustomerUpdate['kyc_status'] });
      setToast('KYC status updated');
      loadCustomers(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const columns: Column<CustomerResponse>[] = [
    { key: 'full_name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'phone', header: 'Phone' },
    { key: 'employment_type', header: 'Employment', render: v => v ? String(v).replace('_', ' ') : '-' },
    { key: 'monthly_income', header: 'Monthly Income', render: v => formatCurrency(v as number | null) },
    { key: 'kyc_status', header: 'KYC Status', render: (v, row) => (
      <select className={getKycPillClass(String(v))} value={String(v)} onChange={e => handleKycStatusChange(row, e.target.value)} style={{ border: 'none', cursor: 'pointer', background: 'inherit', color: 'inherit', fontWeight: 500, fontSize: '0.75rem' }}>
        {KYC_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
      </select>
    )},
    { key: 'created_at', header: 'Created', render: v => formatDate(String(v)) }
  ];
  return (
    <div>
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Customers</h3>
          <button className="btn btn-primary" onClick={openCreateModal}>+ Add Customer</button>
        </div>
        <div className="filters-bar">
          <div className="filter-group">
            <label>Search</label>
            <input type="text" className="input" placeholder="Name, email, phone..." onChange={e => handleSearch(e.target.value)} />
          </div>
          <div className="filter-group">
            <label>KYC Status</label>
            <select className="input" onChange={e => handleKycFilter(e.target.value)}>
              <option value="all">All</option>
              {KYC_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
        </div>
        {error && <div className="error-message">{error}</div>}
        {loading ? (
          <div className="loading"><div className="spinner"></div>Loading...</div>
        ) : (
          <>
            <DataTable data={customers} columns={columns} keyField="id" actions={row => (
              <>
                <button className="btn btn-sm btn-secondary" onClick={() => navigate(`/customers/${row.id}`)}>👁</button>
                <button className="btn btn-sm btn-secondary" onClick={() => openEditModal(row)}>✏️</button>
                <button className="btn btn-sm btn-danger" onClick={() => handleDelete(row.id)}>🗑</button>
              </>
            )} />
            <div className="pagination">
              <div className="pagination-info">Showing {customers.length} of {total}</div>
              <div className="pagination-controls">
                <button className="btn btn-sm btn-secondary" disabled={page === 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
                <button className="btn btn-sm btn-secondary" disabled={customers.length < 20} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{editingCustomer ? 'Edit Customer' : 'Add Customer'}</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label>Full Name <span className="required">*</span></label>
                  <input type="text" className="input" value={form.full_name} onChange={e => setForm(f => ({ ...f, full_name: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label>Email <span className="required">*</span></label>
                  <input type="email" className="input" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Phone <span className="required">*</span></label>
                  <input type="text" className="input" value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label>Date of Birth <span className="required">*</span></label>
                  <input type="date" className="input" value={form.date_of_birth} onChange={e => setForm(f => ({ ...f, date_of_birth: e.target.value }))} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>PAN Number <span className="required">*</span></label>
                  <input type="text" className="input" value={form.pan_number} onChange={e => setForm(f => ({ ...f, pan_number: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label>Aadhaar Number</label>
                  <input type="text" className="input" value={form.aadhaar_number || ''} onChange={e => setForm(f => ({ ...f, aadhaar_number: e.target.value || null }))} />
                </div>
              </div>
              <div className="form-group">
                <label>Address</label>
                <input type="text" className="input" value={form.address || ''} onChange={e => setForm(f => ({ ...f, address: e.target.value || null }))} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>City</label>
                  <input type="text" className="input" value={form.city || ''} onChange={e => setForm(f => ({ ...f, city: e.target.value || null }))} />
                </div>
                <div className="form-group">
                  <label>State</label>
                  <input type="text" className="input" value={form.state || ''} onChange={e => setForm(f => ({ ...f, state: e.target.value || null }))} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Pincode</label>
                  <input type="text" className="input" value={form.pincode || ''} onChange={e => setForm(f => ({ ...f, pincode: e.target.value || null }))} />
                </div>
                <div className="form-group">
                  <label>Employment Type</label>
                  <select className="input" value={form.employment_type || ''} onChange={e => setForm(f => ({ ...f, employment_type: e.target.value as CustomerCreate['employment_type'] || null }))}>
                    <option value="">Select...</option>
                    {EMPLOYMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label>Monthly Income</label>
                <input type="number" className="input" value={form.monthly_income || ''} onChange={e => setForm(f => ({ ...f, monthly_income: e.target.value ? Number(e.target.value) : null }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit}>{editingCustomer ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}