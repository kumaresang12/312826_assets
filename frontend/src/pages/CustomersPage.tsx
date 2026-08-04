import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import DataTable from '../components/DataTable';
import { get_customers, create_customer, update_customer, check_credit_score } from '../api-client';
import type { CustomerResponse, CustomerRequest, CustomerListParams, KYCStatus, CustomerType } from '../types';
import { KYC_STATUS_OPTIONS, CUSTOMER_TYPE_OPTIONS, EMPLOYMENT_TYPE_OPTIONS } from '../types';

export default function CustomersPage() {
  const [customers, setCustomers] = useState<CustomerResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<CustomerRequest>({
    name: '',
    email: '',
    phone: '',
    customer_type: 'individual',
    date_of_birth: null,
    address: null,
    annual_income: null,
    employment_type: null,
    pan_number: null,
  });
  const [toast, setToast] = useState<string | null>(null);
  const [checkingCredit, setCheckingCredit] = useState<string | null>(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const [filters, setFilters] = useState<CustomerListParams>({
    search: searchParams.get('search') || '',
    kyc_status: (searchParams.get('kyc_status') as KYCStatus) || undefined,
    customer_type: (searchParams.get('customer_type') as CustomerType) || undefined,
  });

  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadData = async (params: CustomerListParams = {}) => {
    try {
      setLoading(true);
      setError(null);
      const data = await get_customers(params);
      setCustomers(data.customers);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(filters);
  }, [filters]);

  const updateFilters = (newFilters: Partial<CustomerListParams>) => {
    const updated = { ...filters, ...newFilters };
    setFilters(updated);

    const params = new URLSearchParams();
    Object.entries(updated).forEach(([key, value]) => {
      if (value && value !== '') {
        params.set(key, String(value));
      }
    });
    setSearchParams(params);
  };

  const handleSearchChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => {
      updateFilters({ search: value });
    }, 300));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingId) {
        const updated = await update_customer(editingId, form);
        setCustomers(customers.map(c => c.id === editingId ? updated : c));
        setToast('Customer updated successfully');
      } else {
        const created = await create_customer(form);
        setCustomers([created, ...customers]);
        setToast('Customer created successfully');
      }
      setShowModal(false);
      resetForm();
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const resetForm = () => {
    setForm({
      name: '',
      email: '',
      phone: '',
      customer_type: 'individual',
      date_of_birth: null,
      address: null,
      annual_income: null,
      employment_type: null,
      pan_number: null,
    });
    setEditingId(null);
  };

  const handleEdit = (customer: CustomerResponse) => {
    setForm({
      name: customer.name,
      email: customer.email,
      phone: customer.phone,
      customer_type: customer.customer_type,
      date_of_birth: customer.date_of_birth,
      address: customer.address,
      annual_income: customer.annual_income,
      employment_type: customer.employment_type,
      pan_number: customer.pan_number,
    });
    setEditingId(customer.id);
    setShowModal(true);
  };

  const handleCheckCredit = async (id: string) => {
    setCheckingCredit(id);
    try {
      const result = await check_credit_score(id);
      setCustomers(customers.map(c => c.id === id ? { ...c, credit_score: result.credit_score } : c));
      setToast(`Credit score updated: ${result.credit_score}`);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setCheckingCredit(null);
    }
  };

  const formatCurrency = (amount: number | null) => {
    if (!amount) return '-';
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('en-IN');
  };

  const columns = [
    { key: 'name' as keyof CustomerResponse, header: 'Name' },
    { key: 'email' as keyof CustomerResponse, header: 'Email' },
    { key: 'phone' as keyof CustomerResponse, header: 'Phone' },
    {
      key: 'customer_type' as keyof CustomerResponse,
      header: 'Type',
      render: (value: CustomerResponse[keyof CustomerResponse]) => (
        <span className="pill pill-verified">{String(value)}</span>
      ),
    },
    {
      key: 'kyc_status' as keyof CustomerResponse,
      header: 'KYC Status',
      render: (value: CustomerResponse[keyof CustomerResponse]) => (
        <span className={`pill pill-${value}`}>{String(value)}</span>
      ),
    },
    {
      key: 'annual_income' as keyof CustomerResponse,
      header: 'Annual Income',
      render: (value: CustomerResponse[keyof CustomerResponse]) => formatCurrency(value as number),
    },
    {
      key: 'created_at' as keyof CustomerResponse,
      header: 'Created',
      render: (value: CustomerResponse[keyof CustomerResponse]) => formatDate(String(value)),
    },
    {
      key: 'id' as keyof CustomerResponse,
      header: 'Actions',
      render: (value: CustomerResponse[keyof CustomerResponse], row: CustomerResponse) => (
        <div style={{ display: 'flex', gap: '8px' }}>
          <button className="btn btn-sm btn-secondary" onClick={() => handleEdit(row)}>
            Edit
          </button>
          <button className="btn btn-sm btn-primary" onClick={() => navigate(`/customers/${row.id}`)}>
            View Details
          </button>
          <button
            className="btn btn-sm btn-success"
            onClick={() => handleCheckCredit(row.id)}
            disabled={checkingCredit === row.id}
          >
            {checkingCredit === row.id ? 'Checking...' : 'Check Credit'}
          </button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <div className="topbar">
        <h1 className="page-title">Customers</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>
          + Add Customer
        </button>
      </div>

      {toast && (
        <div className={`toast ${toast.includes('Error') || toast.includes('error') ? 'toast-error' : 'toast-success'}`}>
          {toast}
          <button style={{ float: 'right', background: 'none', border: 'none' }} onClick={() => setToast(null)}>×</button>
        </div>
      )}

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Customer List</h2>
          <button className="btn btn-secondary" onClick={() => loadData(filters)}>
            Refresh
          </button>
        </div>

        <div className="card-content">
          <div className="filters">
            <div className="filter-group">
              <label className="filter-label">Search</label>
              <input
                type="text"
                className="input"
                placeholder="Search customers..."
                defaultValue={filters.search}
                onChange={(e) => handleSearchChange(e.target.value)}
              />
            </div>

            <div className="filter-group">
              <label className="filter-label">KYC Status</label>
              <select
                className="select"
                value={filters.kyc_status || ''}
                onChange={(e) => updateFilters({ kyc_status: e.target.value as KYCStatus || undefined })}
              >
                <option value="">All</option>
                {KYC_STATUS_OPTIONS.map(status => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </select>
            </div>

            <div className="filter-group">
              <label className="filter-label">Customer Type</label>
              <select
                className="select"
                value={filters.customer_type || ''}
                onChange={(e) => updateFilters({ customer_type: e.target.value as CustomerType || undefined })}
              >
                <option value="">All</option>
                {CUSTOMER_TYPE_OPTIONS.map(type => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
            </div>
          </div>

          {error && <div className="error">Error: {error}</div>}

          <DataTable
            data={customers}
            columns={columns}
            loading={loading}
            emptyMessage="No customers found."
          />
        </div>
      </div>

      {showModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">{editingId ? 'Edit Customer' : 'Add Customer'}</h3>
              <button className="btn btn-secondary" onClick={() => { setShowModal(false); resetForm(); }}>×</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-content">
                <div className="form-group">
                  <label className="form-label">Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Email *</label>
                  <input
                    type="email"
                    className="form-input"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Phone *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Customer Type *</label>
                  <select
                    className="form-select"
                    value={form.customer_type}
                    onChange={(e) => setForm({ ...form, customer_type: e.target.value as CustomerType })}
                    required
                  >
                    {CUSTOMER_TYPE_OPTIONS.map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Date of Birth</label>
                  <input
                    type="date"
                    className="form-input"
                    value={form.date_of_birth || ''}
                    onChange={(e) => setForm({ ...form, date_of_birth: e.target.value || null })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Address</label>
                  <textarea
                    className="form-textarea"
                    value={form.address || ''}
                    onChange={(e) => setForm({ ...form, address: e.target.value || null })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Annual Income</label>
                  <input
                    type="number"
                    className="form-input"
                    value={form.annual_income || ''}
                    onChange={(e) => setForm({ ...form, annual_income: e.target.value ? Number(e.target.value) : null })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Employment Type</label>
                  <select
                    className="form-select"
                    value={form.employment_type || ''}
                    onChange={(e) => setForm({ ...form, employment_type: e.target.value as any || null })}
                  >
                    <option value="">Select...</option>
                    {EMPLOYMENT_TYPE_OPTIONS.map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">PAN Number</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.pan_number || ''}
                    onChange={(e) => setForm({ ...form, pan_number: e.target.value || null })}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => { setShowModal(false); resetForm(); }}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingId ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}