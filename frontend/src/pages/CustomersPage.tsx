import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_customers, create_customer, update_customer } from '../api-client';
import type { CustomerResponse, CustomerListParams, CustomerRequest, CustomerUpdateRequest } from '../types';
import { CHANNEL_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function CustomersPage() {
  const [customers, setCustomers] = useState<CustomerResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<CustomerResponse | null>(null);
  const [createForm, setCreateForm] = useState<CustomerRequest>({
    name: '',
    email: '',
    phone: '',
    company: '',
    preferred_channel: null
  });
  const [editForm, setEditForm] = useState<CustomerUpdateRequest>({});
  const [filters, setFilters] = useState<CustomerListParams>({});
  const navigate = useNavigate();

  const loadCustomers = async (params: CustomerListParams) => {
    setLoading(true);
    setError(null);
    try {
      const data = await get_customers(params);
      setCustomers(data.customers);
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
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleFilterChange = (key: keyof CustomerListParams, value: string) => {
    const newFilters = { ...filters };
    if (value === '' || value === 'All') {
      delete newFilters[key];
    } else {
      (newFilters as any)[key] = value;
    }
    setFilters(newFilters);
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const newCustomer = await create_customer(createForm);
      setCustomers([newCustomer, ...customers]);
      setShowCreateModal(false);
      setCreateForm({
        name: '',
        email: '',
        phone: '',
        company: '',
        preferred_channel: null
      });
      setToast('Customer created successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCustomer) return;
    try {
      const updatedCustomer = await update_customer(editingCustomer.id, editForm);
      setCustomers(customers.map(c => c.id === updatedCustomer.id ? updatedCustomer : c));
      setShowEditModal(false);
      setEditingCustomer(null);
      setEditForm({});
      setToast('Customer updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleEdit = (customer: CustomerResponse) => {
    setEditingCustomer(customer);
    setEditForm({
      name: customer.name,
      email: customer.email,
      phone: customer.phone,
      company: customer.company,
      preferred_channel: customer.preferred_channel
    });
    setShowEditModal(true);
  };

  const columns: Column<CustomerResponse>[] = [
    { key: 'customer_number', header: 'Customer #' },
    { key: 'name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'company', header: 'Company', render: (value) => value || 'N/A' },
    { key: 'total_tickets', header: 'Total Tickets' },
    {
      key: 'avg_csat',
      header: 'Avg CSAT',
      render: (value) => value ? Number(value).toFixed(1) : 'N/A'
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => new Date(value as string).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (value, row) => (
        <div className="actions">
          <button className="button secondary" onClick={() => navigate(`/customers/${row.id}`)}>
            Details
          </button>
          <button className="icon-button" onClick={() => handleEdit(row)}>
            Edit
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Customers</h1>
        <div className="page-actions">
          <button className="button" onClick={() => setShowCreateModal(true)}>
            + New Customer
          </button>
          <button className="button secondary" onClick={() => loadCustomers(filters)}>
            Refresh
          </button>
        </div>
      </div>

      <div className="filters">
        <div className="form-group">
          <input
            type="text"
            className="form-input"
            placeholder="Search customers..."
            value={filters.search || ''}
            onChange={(e) => handleFilterChange('search', e.target.value)}
          />
        </div>
      </div>

      {error && (
        <div className="card">
          <div className="card-content">
            <div style={{ color: 'var(--danger)' }}>Error: {error}</div>
          </div>
        </div>
      )}

      <DataTable
        data={customers}
        columns={columns}
        loading={loading}
        emptyMessage="No customers found"
      />

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Create New Customer</h3>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <form className="form" onSubmit={handleCreateSubmit}>
                <div className="form-group">
                  <label className="form-label">Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    required
                    value={createForm.name}
                    onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Email *</label>
                  <input
                    type="email"
                    className="form-input"
                    required
                    value={createForm.email}
                    onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input
                    type="tel"
                    className="form-input"
                    value={createForm.phone || ''}
                    onChange={(e) => setCreateForm({ ...createForm, phone: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Company</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.company || ''}
                    onChange={(e) => setCreateForm({ ...createForm, company: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Preferred Channel</label>
                  <select
                    className="form-select"
                    value={createForm.preferred_channel || ''}
                    onChange={(e) => setCreateForm({ ...createForm, preferred_channel: e.target.value as any || null })}
                  >
                    <option value="">None</option>
                    {CHANNEL_OPTIONS.map(channel => (
                      <option key={channel} value={channel}>{channel}</option>
                    ))}
                  </select>
                </div>
                <div className="form-actions">
                  <button type="button" className="button secondary" onClick={() => setShowCreateModal(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="button">
                    Create Customer
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {showEditModal && editingCustomer && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Customer</h3>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <form className="form" onSubmit={handleEditSubmit}>
                <div className="form-group">
                  <label className="form-label">Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.name || ''}
                    onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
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
                  <label className="form-label">Phone</label>
                  <input
                    type="tel"
                    className="form-input"
                    value={editForm.phone || ''}
                    onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Company</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.company || ''}
                    onChange={(e) => setEditForm({ ...editForm, company: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Preferred Channel</label>
                  <select
                    className="form-select"
                    value={editForm.preferred_channel || ''}
                    onChange={(e) => setEditForm({ ...editForm, preferred_channel: e.target.value as any || null })}
                  >
                    <option value="">None</option>
                    {CHANNEL_OPTIONS.map(channel => (
                      <option key={channel} value={channel}>{channel}</option>
                    ))}
                  </select>
                </div>
                <div className="form-actions">
                  <button type="button" className="button secondary" onClick={() => setShowEditModal(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="button">
                    Update Customer
                  </button>
                </div>
              </form>
            </div>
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