import { useEffect, useState } from 'react';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import { get_customers, create_customer, update_customer, delete_customer } from '../api-client';
import type { 
  CustomerResponse, 
  CustomerListParams, 
  CustomerRequest,
  CustomerType
} from '../types';
import { CUSTOMER_TYPE_OPTIONS } from '../types';

export default function CustomersPage() {
  const [customers, setCustomers] = useState<CustomerResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<CustomerResponse | null>(null);
  const [filters, setFilters] = useState<CustomerListParams>({});
  const [form, setForm] = useState<CustomerRequest>({
    name: '',
    customer_type: 'b2c',
    gstin: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    state: '',
    pincode: ''
  });
  const [toast, setToast] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [states, setStates] = useState<string[]>([]);

  const loadCustomers = async (params: CustomerListParams = {}) => {
    try {
      const response = await get_customers(params);
      setCustomers(response.data);
      
      // Extract unique states for filter
      const uniqueStates = Array.from(new Set(response.data.map(c => c.state).filter(Boolean)));
      setStates(uniqueStates);
      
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

  const handleFilterChange = (key: keyof CustomerListParams, value: string) => {
    setFilters(prev => ({
      ...prev,
      [key]: value === '' ? undefined : value
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingCustomer) {
        await update_customer(editingCustomer.id, form);
        setToast('Customer updated successfully');
      } else {
        await create_customer(form);
        setToast('Customer created successfully');
      }
      setShowModal(false);
      setEditingCustomer(null);
      loadCustomers(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleEdit = (customer: CustomerResponse) => {
    setForm({
      name: customer.name,
      customer_type: customer.customer_type,
      gstin: customer.gstin || '',
      email: customer.email || '',
      phone: customer.phone || '',
      address: customer.address || '',
      city: customer.city || '',
      state: customer.state,
      pincode: customer.pincode || ''
    });
    setEditingCustomer(customer);
    setShowModal(true);
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this customer?')) return;
    
    setDeleting(id);
    try {
      await delete_customer(id);
      setToast('Customer deleted successfully');
      loadCustomers(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setDeleting(null);
    }
  };

  const handleCreate = () => {
    setForm({
      name: '',
      customer_type: 'b2c',
      gstin: '',
      email: '',
      phone: '',
      address: '',
      city: '',
      state: '',
      pincode: ''
    });
    setEditingCustomer(null);
    setShowModal(true);
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 2
    }).format(amount);
  };

  const columns: Column<CustomerResponse>[] = [
    { key: 'name', header: 'Name' },
    { 
      key: 'customer_type', 
      header: 'Type',
      render: (value) => (
        <span className={`badge badge-${String(value)}`}>
          {String(value).toUpperCase()}
        </span>
      )
    },
    { key: 'gstin', header: 'GSTIN' },
    { key: 'state', header: 'State' },
    { key: 'total_transactions', header: 'Transactions' },
    { 
      key: 'total_amount', 
      header: 'Total Amount',
      render: (value) => <span className="currency">{formatCurrency(Number(value))}</span>
    },
    { 
      key: 'created_at', 
      header: 'Created',
      render: (value) => new Date(String(value)).toLocaleDateString('en-GB')
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="action-buttons">
          <button 
            className="btn btn-sm btn-secondary" 
            onClick={() => handleEdit(row)}
          >
            Edit
          </button>
          <button 
            className="btn btn-sm btn-danger" 
            onClick={() => handleDelete(row.id)}
            disabled={deleting === row.id}
          >
            {deleting === row.id ? 'Deleting...' : 'Delete'}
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
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h1 className="page-title">Customers</h1>
            <p className="page-subtitle">Manage customer and vendor master data</p>
          </div>
          <button className="btn btn-primary" onClick={handleCreate}>
            + Add Customer
          </button>
        </div>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input
            type="text"
            className="input"
            placeholder="Search customers..."
            value={filters.search || ''}
            onChange={(e) => handleFilterChange('search', e.target.value)}
          />
        </div>
        
        <div className="filter-group">
          <label className="filter-label">Type</label>
          <select
            className="select"
            value={filters.customer_type || ''}
            onChange={(e) => handleFilterChange('customer_type', e.target.value as CustomerType)}
          >
            <option value="">All Types</option>
            {CUSTOMER_TYPE_OPTIONS.map(type => (
              <option key={type} value={type}>
                {type.toUpperCase()}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label className="filter-label">State</label>
          <select
            className="select"
            value={filters.state || ''}
            onChange={(e) => handleFilterChange('state', e.target.value)}
          >
            <option value="">All States</option>
            {states.map(state => (
              <option key={state} value={state}>{state}</option>
            ))}
          </select>
        </div>
      </div>

      {error && <div className="error">Error: {error}</div>}

      <DataTable data={customers} columns={columns} />

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">
                {editingCustomer ? 'Edit Customer' : 'Create Customer'}
              </h3>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name *</label>
                  <input
                    type="text"
                    className="form-control"
                    value={form.name}
                    onChange={(e) => setForm(prev => ({ ...prev, name: e.target.value }))}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Customer Type *</label>
                  <select
                    className="form-control"
                    value={form.customer_type}
                    onChange={(e) => setForm(prev => ({ ...prev, customer_type: e.target.value as CustomerType }))}
                    required
                  >
                    {CUSTOMER_TYPE_OPTIONS.map(type => (
                      <option key={type} value={type}>
                        {type.toUpperCase()}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">GSTIN</label>
                  <input
                    type="text"
                    className="form-control"
                    value={form.gstin}
                    onChange={(e) => setForm(prev => ({ ...prev, gstin: e.target.value }))}
                    pattern="^\d{2}[A-Z]{5}\d{4}[A-Z]{1}[A-Z\d]{1}[Z]{1}[A-Z\d]{1}$"
                    placeholder="22AAAAA0000A1Z5"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input
                    type="email"
                    className="form-control"
                    value={form.email}
                    onChange={(e) => setForm(prev => ({ ...prev, email: e.target.value }))}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input
                    type="tel"
                    className="form-control"
                    value={form.phone}
                    onChange={(e) => setForm(prev => ({ ...prev, phone: e.target.value }))}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Address</label>
                  <textarea
                    className="form-control textarea"
                    value={form.address}
                    onChange={(e) => setForm(prev => ({ ...prev, address: e.target.value }))}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">City</label>
                  <input
                    type="text"
                    className="form-control"
                    value={form.city}
                    onChange={(e) => setForm(prev => ({ ...prev, city: e.target.value }))}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">State *</label>
                  <input
                    type="text"
                    className="form-control"
                    value={form.state}
                    onChange={(e) => setForm(prev => ({ ...prev, state: e.target.value }))}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Pincode</label>
                  <input
                    type="text"
                    className="form-control"
                    value={form.pincode}
                    onChange={(e) => setForm(prev => ({ ...prev, pincode: e.target.value }))}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingCustomer ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast" onClick={() => setToast(null)}>
          {toast}
        </div>
      )}
    </div>
  );
}