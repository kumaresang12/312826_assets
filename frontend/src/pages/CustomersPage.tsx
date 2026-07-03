import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { get_customers, create_customer } from '../api-client'
import { CUSTOMER_STATUS_OPTIONS, EMPLOYMENT_TYPE_OPTIONS } from '../types'
import type { Customer, CustomerCreate, CustomerListParams } from '../types'
import DataTable, { Column } from '../components/DataTable'

export default function CustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<CustomerListParams>({});
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [createForm, setCreateForm] = useState<CustomerCreate>({
    name: '',
    email: '',
    phone: '',
    pan_number: '',
    address: '',
    annual_income: null,
    employment_type: 'salaried',
  });
  const [toast, setToast] = useState<string | null>(null);
  const [createLoading, setCreateLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    loadData();
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadData = async () => {
    try {
      setLoading(true);
      const data = await get_customers(filters);
      setCustomers(data.data);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setCreateLoading(true);
      const newCustomer = await create_customer(createForm);
      setCustomers(prev => [newCustomer, ...prev]);
      setShowCreateModal(false);
      setCreateForm({
        name: '',
        email: '',
        phone: '',
        pan_number: '',
        address: '',
        annual_income: null,
        employment_type: 'salaried',
      });
      setToast('Customer created successfully');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setCreateLoading(false);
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

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-IN');
  };

  const columns: Column<Customer>[] = [
    { key: 'name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'phone', header: 'Phone' },
    {
      key: 'employment_type',
      header: 'Employment',
      render: (value) => value ? (
        <span className={`status-pill employment-${value}`}>
          {String(value).replace('_', ' ').toUpperCase()}
        </span>
      ) : '-'
    },
    {
      key: 'annual_income',
      header: 'Income',
      render: (value) => formatCurrency(value as number | null)
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => (
        <span className={`status-pill status-${value}`}>
          {String(value).toUpperCase()}
        </span>
      )
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => formatDate(value as string)
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <button
          className="btn btn-sm btn-primary"
          onClick={() => navigate(`/customers/${row.id}`)}
        >
          View Details
        </button>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Customers</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          + Add Customer
        </button>
      </div>

      <div className="filter-bar">
        <div className="form-group">
          <input
            className="form-input"
            placeholder="Search by name, email, or phone..."
            value={filters.search || ''}
            onChange={e => setFilters(prev => ({ ...prev, search: e.target.value }))}
          />
        </div>
        <div className="form-group">
          <select
            className="form-select"
            value={filters.status || ''}
            onChange={e => setFilters(prev => ({ ...prev, status: e.target.value as any }))}
          >
            <option value="">All Statuses</option>
            {CUSTOMER_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>
                {status.charAt(0).toUpperCase() + status.slice(1)}
              </option>
            ))}
          </select>
        </div>
        <button className="btn btn-secondary" onClick={loadData}>
          Refresh
        </button>
      </div>

      {loading && <div>Loading customers...</div>}
      {error && <div style={{ color: 'var(--danger-color)' }}>Error: {error}</div>}
      {!loading && !error && (
        <DataTable
          data={customers}
          columns={columns}
          emptyMessage="No customers found"
        />
      )}

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add New Customer</h2>
              <button onClick={() => setShowCreateModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Name *</label>
                    <input
                      className="form-input"
                      required
                      value={createForm.name}
                      onChange={e => setCreateForm(prev => ({ ...prev, name: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Email *</label>
                    <input
                      className="form-input"
                      type="email"
                      required
                      value={createForm.email}
                      onChange={e => setCreateForm(prev => ({ ...prev, email: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Phone *</label>
                    <input
                      className="form-input"
                      required
                      value={createForm.phone}
                      onChange={e => setCreateForm(prev => ({ ...prev, phone: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">PAN Number *</label>
                    <input
                      className="form-input"
                      required
                      value={createForm.pan_number}
                      onChange={e => setCreateForm(prev => ({ ...prev, pan_number: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Annual Income</label>
                    <input
                      className="form-input"
                      type="number"
                      value={createForm.annual_income || ''}
                      onChange={e => setCreateForm(prev => ({ ...prev, annual_income: e.target.value ? Number(e.target.value) : null }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Employment Type</label>
                    <select
                      className="form-select"
                      value={createForm.employment_type || ''}
                      onChange={e => setCreateForm(prev => ({ ...prev, employment_type: e.target.value as any }))}
                    >
                      <option value="">Select</option>
                      {EMPLOYMENT_TYPE_OPTIONS.map(type => (
                        <option key={type} value={type}>
                          {type.charAt(0).toUpperCase() + type.slice(1).replace('_', ' ')}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group form-grid-full">
                    <label className="form-label">Address</label>
                    <textarea
                      className="form-textarea"
                      value={createForm.address || ''}
                      onChange={e => setCreateForm(prev => ({ ...prev, address: e.target.value }))}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={createLoading}>
                  {createLoading ? <span className="loading-spinner"></span> : null}
                  Create Customer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('Error') ? 'error' : 'success'}`}>
          {toast}
        </div>
      )}
    </div>
  );
}