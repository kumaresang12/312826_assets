import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { get_customers, create_customer, update_customer } from '../api-client';
import type { CustomerResponse, CustomerRequest, CustomerListParams } from '../types';
import { CUSTOMER_STATUS_OPTIONS, EMPLOYMENT_STATUS_OPTIONS } from '../types';

export default function CustomersPage() {
  const [customers, setCustomers] = useState<CustomerResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<CustomerListParams>({});
  const [showModal, setShowModal] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<CustomerResponse | null>(null);
  const [form, setForm] = useState<CustomerRequest>({
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    date_of_birth: '',
    address: '',
    employment_status: 'employed',
    annual_income: 0,
  });
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const loadCustomers = async (params: CustomerListParams = {}) => {
    try {
      setLoading(true);
      const response = await get_customers(params);
      setCustomers(response.customers);
      setError(null);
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
      const timer = setTimeout(() => setToast(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editingCustomer) {
        const updated = await update_customer(editingCustomer.id, form);
        setCustomers(customers.map(c => c.id === updated.id ? updated : c));
        setToast('Customer updated successfully');
      } else {
        const created = await create_customer(form);
        setCustomers([...customers, created]);
        setToast('Customer created successfully');
      }
      setShowModal(false);
      setEditingCustomer(null);
      setForm({
        first_name: '',
        last_name: '',
        email: '',
        phone: '',
        date_of_birth: '',
        address: '',
        employment_status: 'employed',
        annual_income: 0,
      });
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (customer: CustomerResponse) => {
    setEditingCustomer(customer);
    setForm({
      first_name: customer.first_name,
      last_name: customer.last_name,
      email: customer.email,
      phone: customer.phone,
      date_of_birth: customer.date_of_birth,
      address: customer.address || '',
      employment_status: customer.employment_status || 'employed',
      annual_income: customer.annual_income || 0,
    });
    setShowModal(true);
  };

  const columns: Column<CustomerResponse>[] = [
    { key: 'first_name', header: 'First Name' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'email', header: 'Email' },
    { key: 'phone', header: 'Phone' },
    {
      key: 'employment_status',
      header: 'Employment',
      render: (value) => value ? (
        <span className={`status-pill employment-${value}`}>
          {String(value).replace('_', ' ')}
        </span>
      ) : ''
    },
    {
      key: 'annual_income',
      header: 'Annual Income',
      render: (value) => value ? `₹${Number(value).toLocaleString('en-IN')}` : ''
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => (
        <span className={`status-pill status-${value}`}>
          {String(value)}
        </span>
      )
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <button
          className="btn btn-sm btn-secondary"
          onClick={() => handleEdit(row)}
        >
          Edit
        </button>
      )
    }
  ];

  if (loading) {
    return <div className="loading">Loading customers...</div>;
  }

  return (
    <div className="page">
      <div className="page-header">
        <h1 className="page-title">Customers</h1>
        <button
          className="btn btn-primary"
          onClick={() => {
            setEditingCustomer(null);
            setForm({
              first_name: '',
              last_name: '',
              email: '',
              phone: '',
              date_of_birth: '',
              address: '',
              employment_status: 'employed',
              annual_income: 0,
            });
            setShowModal(true);
          }}
        >
          + Add Customer
        </button>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input
            type="text"
            className="input"
            placeholder="Search customers..."
            value={filters.search || ''}
            onChange={(e) => setFilters({ ...filters, search: e.target.value })}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="select"
            value={filters.status || ''}
            onChange={(e) => setFilters({ ...filters, status: e.target.value as any })}
          >
            <option value="">All Statuses</option>
            {CUSTOMER_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
      </div>

      {error && <div className="toast error">{error}</div>}

      <DataTable data={customers} columns={columns} />

      {showModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">
                {editingCustomer ? 'Edit Customer' : 'Add Customer'}
              </h2>
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => setShowModal(false)}
              >
                ✕
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">First Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    required
                    value={form.first_name}
                    onChange={(e) => setForm({ ...form, first_name: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    required
                    value={form.last_name}
                    onChange={(e) => setForm({ ...form, last_name: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Email *</label>
                  <input
                    type="email"
                    className="form-input"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone *</label>
                  <input
                    type="tel"
                    className="form-input"
                    required
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Date of Birth *</label>
                  <input
                    type="date"
                    className="form-input"
                    required
                    value={form.date_of_birth}
                    onChange={(e) => setForm({ ...form, date_of_birth: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Address</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Employment Status</label>
                  <select
                    className="form-input"
                    value={form.employment_status || ''}
                    onChange={(e) => setForm({ ...form, employment_status: e.target.value as any })}
                  >
                    {EMPLOYMENT_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>
                        {status.replace('_', ' ')}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Annual Income</label>
                  <input
                    type="number"
                    className="form-input"
                    min="0"
                    value={form.annual_income || ''}
                    onChange={(e) => setForm({ ...form, annual_income: Number(e.target.value) })}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowModal(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={submitting}
                >
                  {submitting ? 'Saving...' : editingCustomer ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${error ? 'error' : 'success'}`}>
          {toast}
        </div>
      )}
    </div>
  );
}