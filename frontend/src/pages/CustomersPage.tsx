import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import DataTable from '../components/DataTable';
import { list_customers, update_customer, update_customer_status } from '../api-client';
import type { CustomerResponse, CustomerListParams, CustomerUpdateRequest, CustomerStatus } from '../types';
import { CUSTOMER_STATUS_OPTIONS } from '../types';

function CustomersPage() {
  const [customers, setCustomers] = useState<CustomerResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [editingCustomer, setEditingCustomer] = useState<CustomerResponse | null>(null);
  const [editForm, setEditForm] = useState<CustomerUpdateRequest>({});
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const [filters, setFilters] = useState<CustomerListParams>({
    search: searchParams.get('search') || '',
    status: (searchParams.get('status') as CustomerStatus) || undefined,
    page: Number(searchParams.get('page')) || 1,
    page_size: 20
  });

  useEffect(() => {
    loadCustomers();
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadCustomers = async () => {
    try {
      setLoading(true);
      const data = await list_customers(filters);
      setCustomers(data.customers);
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (key: keyof CustomerListParams, value: any) => {
    const newFilters = { ...filters, [key]: value, page: 1 };
    setFilters(newFilters);
    
    const params = new URLSearchParams();
    Object.entries(newFilters).forEach(([k, v]) => {
      if (v !== undefined && v !== '' && v !== null) {
        params.set(k, String(v));
      }
    });
    setSearchParams(params);
  };

  const handleEdit = (customer: CustomerResponse) => {
    setEditingCustomer(customer);
    setEditForm({
      first_name: customer.first_name,
      last_name: customer.last_name,
      email: customer.email,
      phone_number: customer.phone_number,
      date_of_birth: customer.date_of_birth || undefined,
      address: customer.address || undefined,
      city: customer.city || undefined,
      state: customer.state || undefined,
      postal_code: customer.postal_code || undefined,
      country: customer.country || undefined
    });
  };

  const handleUpdate = async () => {
    if (!editingCustomer) return;
    
    try {
      await update_customer(editingCustomer.id, editForm);
      setToast('Customer updated successfully');
      setEditingCustomer(null);
      loadCustomers();
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleStatusChange = async (customer: CustomerResponse, newStatus: CustomerStatus) => {
    try {
      await update_customer_status(customer.id, { status: newStatus });
      setToast('Status updated successfully');
      loadCustomers();
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const columns = [
    {
      key: 'customer_id' as keyof CustomerResponse,
      header: 'Customer ID',
      render: (value: any) => <span className="customer-id">{value}</span>
    },
    { key: 'first_name' as keyof CustomerResponse, header: 'First Name' },
    { key: 'last_name' as keyof CustomerResponse, header: 'Last Name' },
    { key: 'email' as keyof CustomerResponse, header: 'Email' },
    { key: 'phone_number' as keyof CustomerResponse, header: 'Phone' },
    {
      key: 'status' as keyof CustomerResponse,
      header: 'Status',
      render: (value: any, row: CustomerResponse) => (
        <select 
          className={`status-badge status-${value}`}
          value={value}
          onChange={(e) => handleStatusChange(row, e.target.value as CustomerStatus)}
          style={{ border: 'none', background: 'transparent' }}
        >
          {CUSTOMER_STATUS_OPTIONS.map(status => (
            <option key={status} value={status}>{status}</option>
          ))}
        </select>
      )
    },
    {
      key: 'verified_at' as keyof CustomerResponse,
      header: 'Verified At',
      render: (value: any) => value ? new Date(value).toLocaleDateString() : '-'
    },
    {
      key: 'created_at' as keyof CustomerResponse,
      header: 'Created At',
      render: (value: any) => new Date(value).toLocaleDateString()
    },
    {
      key: 'id' as keyof CustomerResponse,
      header: 'Actions',
      render: (value: any, row: CustomerResponse) => (
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button
            onClick={() => navigate(`/customers/${row.id}`)}
            className="btn"
          >
            View Details
          </button>
          <button
            onClick={() => handleEdit(row)}
            className="btn btn-primary"
          >
            Edit
          </button>
        </div>
      )
    }
  ];

  if (loading) {
    return <div className="loading">Loading customers...</div>;
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Customers</h1>
        <p className="page-subtitle">Manage customer registrations and verifications</p>
        <button onClick={loadCustomers} className="btn">
          Refresh
        </button>
      </div>

      <div className="filter-bar">
        <input
          type="text"
          placeholder="Search customers..."
          className="form-input search-input"
          value={filters.search || ''}
          onChange={(e) => handleFilterChange('search', e.target.value)}
        />
        <select
          className="form-select"
          value={filters.status || ''}
          onChange={(e) => handleFilterChange('status', e.target.value || undefined)}
        >
          <option value="">All Statuses</option>
          {CUSTOMER_STATUS_OPTIONS.map(status => (
            <option key={status} value={status}>{status}</option>
          ))}
        </select>
      </div>

      {error && (
        <div className="card" style={{ color: 'var(--danger)' }}>
          Error: {error}
        </div>
      )}

      <DataTable data={customers} columns={columns} />

      {editingCustomer && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Edit Customer</h2>
              <button
                onClick={() => setEditingCustomer(null)}
                className="close-btn"
              >
                ×
              </button>
            </div>
            
            <div className="form-grid">
              <div className="form-group">
                <label className="form-label">First Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={editForm.first_name || ''}
                  onChange={(e) => setEditForm({ ...editForm, first_name: e.target.value })}
                />
              </div>
              
              <div className="form-group">
                <label className="form-label">Last Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={editForm.last_name || ''}
                  onChange={(e) => setEditForm({ ...editForm, last_name: e.target.value })}
                />
              </div>
              
              <div className="form-group">
                <label className="form-label">Email</label>
                <input
                  type="email"
                  className="form-input"
                  value={editForm.email || ''}
                  onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                />
              </div>
              
              <div className="form-group">
                <label className="form-label">Phone Number</label>
                <input
                  type="tel"
                  className="form-input"
                  value={editForm.phone_number || ''}
                  onChange={(e) => setEditForm({ ...editForm, phone_number: e.target.value })}
                />
              </div>
              
              <div className="form-group">
                <label className="form-label">Date of Birth</label>
                <input
                  type="date"
                  className="form-input"
                  value={editForm.date_of_birth || ''}
                  onChange={(e) => setEditForm({ ...editForm, date_of_birth: e.target.value })}
                />
              </div>
              
              <div className="form-group">
                <label className="form-label">Address</label>
                <input
                  type="text"
                  className="form-input"
                  value={editForm.address || ''}
                  onChange={(e) => setEditForm({ ...editForm, address: e.target.value })}
                />
              </div>
              
              <div className="form-group">
                <label className="form-label">City</label>
                <input
                  type="text"
                  className="form-input"
                  value={editForm.city || ''}
                  onChange={(e) => setEditForm({ ...editForm, city: e.target.value })}
                />
              </div>
              
              <div className="form-group">
                <label className="form-label">State</label>
                <input
                  type="text"
                  className="form-input"
                  value={editForm.state || ''}
                  onChange={(e) => setEditForm({ ...editForm, state: e.target.value })}
                />
              </div>
              
              <div className="form-group">
                <label className="form-label">Postal Code</label>
                <input
                  type="text"
                  className="form-input"
                  value={editForm.postal_code || ''}
                  onChange={(e) => setEditForm({ ...editForm, postal_code: e.target.value })}
                />
              </div>
              
              <div className="form-group">
                <label className="form-label">Country</label>
                <input
                  type="text"
                  className="form-input"
                  value={editForm.country || ''}
                  onChange={(e) => setEditForm({ ...editForm, country: e.target.value })}
                />
              </div>
            </div>
            
            <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem' }}>
              <button onClick={handleUpdate} className="btn btn-primary">
                Update Customer
              </button>
              <button onClick={() => setEditingCustomer(null)} className="btn">
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${error ? 'error' : ''}`}>
          {toast}
        </div>
      )}
    </div>
  );
}

export default CustomersPage;