import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_customers, create_customer, update_customer, delete_customer } from '../api-client';
import type { Customer, CustomerCreate, CustomerUpdate, CustomerListParams, CustomerStatus, EmploymentType } from '../types';
import { CUSTOMER_STATUS_OPTIONS, EMPLOYMENT_TYPE_OPTIONS } from '../types';
export default function CustomersPage() {
  const navigate = useNavigate();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<CustomerListParams>({});
  const [showModal, setShowModal] = useState(false);
  const [editCustomer, setEditCustomer] = useState<Customer | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [form, setForm] = useState<CustomerCreate>({
    full_name: '', email: '', phone: '', date_of_birth: '', pan_number: '',
    address: '', city: '', state: '', pincode: '', employment_type: 'salaried', monthly_income: 0,
  });
  const loadData = async (params: CustomerListParams) => {
    setLoading(true);
    try {
      const res = await list_customers(params);
      setCustomers(res.items);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData(filters);
  }, [filters]);
  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => {
      setFilters((f) => ({ ...f, search: value || undefined }));
    }, 300);
    setDebounce(t);
  };
  const handleStatusFilter = (value: string) => {
    setFilters((f) => ({ ...f, status: value === 'all' ? undefined : (value as CustomerStatus) }));
  };
  const openCreateModal = () => {
    setEditCustomer(null);
    setForm({
      full_name: '', email: '', phone: '', date_of_birth: '', pan_number: '',
      address: '', city: '', state: '', pincode: '', employment_type: 'salaried', monthly_income: 0,
    });
    setShowModal(true);
  };
  const openEditModal = (customer: Customer) => {
    setEditCustomer(customer);
    setForm({
      full_name: customer.full_name, email: customer.email, phone: customer.phone,
      date_of_birth: customer.date_of_birth, pan_number: customer.pan_number, address: customer.address,
      city: customer.city, state: customer.state, pincode: customer.pincode,
      employment_type: customer.employment_type, monthly_income: customer.monthly_income,
    });
    setShowModal(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editCustomer) {
        const updateData: CustomerUpdate = {
          full_name: form.full_name, phone: form.phone, address: form.address,
          city: form.city, state: form.state, pincode: form.pincode,
          employment_type: form.employment_type, monthly_income: form.monthly_income,
        };
        await update_customer(editCustomer.id, updateData);
        setToast('Customer updated successfully');
      } else {
        await create_customer(form);
        setToast('Customer created successfully');
      }
      setShowModal(false);
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (customer: Customer) => {
    if (!window.confirm(`Delete customer "${customer.full_name}"?`)) return;
    try {
      await delete_customer(customer.id);
      setToast('Customer deleted');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const formatCurrency = (amount: number) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount);
  const formatDate = (date: string) => new Date(date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  const columns: Column<Customer>[] = [
    { key: 'full_name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'phone', header: 'Phone' },
    { key: 'employment_type', header: 'Employment', render: (v) => String(v).replace('_', ' ') },
    { key: 'monthly_income', header: 'Income', render: (v) => formatCurrency(v as number) },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'created_at', header: 'Created', render: (v) => formatDate(v as string) },
  ];
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Customers</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Add Customer</button>
      </div>
      <div className="card">
        <div className="card-body">
          <div className="filters-bar">
            <input
              type="text"
              className="filter-input"
              placeholder="Search by name or email..."
              onChange={(e) => handleSearch(e.target.value)}
            />
            <select className="filter-select" onChange={(e) => handleStatusFilter(e.target.value)} defaultValue="all">
              <option value="all">All Status</option>
              {CUSTOMER_STATUS_OPTIONS.map((s) => (<option key={s} value={s}>{s}</option>))}
            </select>
          </div>
          <DataTable<Customer>
            data={customers}
            columns={columns}
            loading={loading}
            emptyMessage="No customers found. Add your first customer."
            actions={(row) => (
              <>
                <button className="btn btn-sm btn-secondary" onClick={() => navigate(`/customers/${row.id}`)}>View</button>
                <button className="btn btn-sm btn-icon" onClick={() => openEditModal(row)}>✏️</button>
                <button className="btn btn-sm btn-icon" onClick={() => handleDelete(row)}>🗑️</button>
              </>
            )}
          />
        </div>
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editCustomer ? 'Edit Customer' : 'Add Customer'}</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label required">Full Name</label>
                    <input className="form-input" required value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Email</label>
                    <input className="form-input" type="email" required value={form.email} disabled={!!editCustomer} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label required">Phone</label>
                    <input className="form-input" required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Date of Birth</label>
                    <input className="form-input" type="date" required value={form.date_of_birth} disabled={!!editCustomer} onChange={(e) => setForm({ ...form, date_of_birth: e.target.value })} />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label required">PAN Number</label>
                    <input className="form-input" required maxLength={10} value={form.pan_number} disabled={!!editCustomer} onChange={(e) => setForm({ ...form, pan_number: e.target.value.toUpperCase() })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Employment Type</label>
                    <select className="form-select" required value={form.employment_type} onChange={(e) => setForm({ ...form, employment_type: e.target.value as EmploymentType })}>
                      {EMPLOYMENT_TYPE_OPTIONS.map((t) => (<option key={t} value={t}>{t.replace('_', ' ')}</option>))}
                    </select>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label required">Monthly Income (₹)</label>
                  <input className="form-input" type="number" required min={0} value={form.monthly_income} onChange={(e) => setForm({ ...form, monthly_income: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Address</label>
                  <textarea className="form-textarea" required value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label required">City</label>
                    <input className="form-input" required value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label required">State</label>
                    <input className="form-input" required value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label required">Pincode</label>
                  <input className="form-input" required maxLength={6} value={form.pincode} onChange={(e) => setForm({ ...form, pincode: e.target.value })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}