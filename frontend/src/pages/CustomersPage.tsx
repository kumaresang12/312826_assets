import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import type { CustomerResponse, CustomerListParams, CreateCustomerRequest, UpdateCustomerRequest } from '../types';
import { CUSTOMER_STATUS_OPTIONS } from '../types';
import { get_customers, create_customer, update_customer } from '../api-client';

export default function CustomersPage() {
  const navigate = useNavigate();
  const [customers, setCustomers] = useState<CustomerResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<CustomerResponse | null>(null);
  const [updatingStatus, setUpdatingStatus] = useState<string | null>(null);
  
  const [filters, setFilters] = useState<CustomerListParams>({});
  const [createForm, setCreateForm] = useState<CreateCustomerRequest>({
    name: '',
    email: '',
    phone: '',
    credit_limit: 5000
  });
  const [editForm, setEditForm] = useState<UpdateCustomerRequest>({});

  useEffect(() => {
    loadCustomers();
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadCustomers = async () => {
    try {
      setLoading(true);
      const response = await get_customers(filters);
      setCustomers(response.data);
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const customer = await create_customer(createForm);
      setCustomers(prev => [customer, ...prev]);
      setShowCreateModal(false);
      setCreateForm({
        name: '',
        email: '',
        phone: '',
        credit_limit: 5000
      });
      setToast('Customer created successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCustomer) return;
    
    try {
      const updated = await update_customer(editingCustomer.id, editForm);
      setCustomers(prev => prev.map(c => c.id === updated.id ? updated : c));
      setShowEditModal(false);
      setEditingCustomer(null);
      setEditForm({});
      setToast('Customer updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleStatusUpdate = async (id: string, status: string) => {
    try {
      setUpdatingStatus(id);
      const updated = await update_customer(id, { status: status as any });
      setCustomers(prev => prev.map(c => c.id === updated.id ? updated : c));
      setToast('Status updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setUpdatingStatus(null);
    }
  };

  const openEditModal = (customer: CustomerResponse) => {
    setEditingCustomer(customer);
    setEditForm({
      name: customer.name,
      email: customer.email,
      phone: customer.phone,
      company: customer.company,
      address: customer.address,
      status: customer.status,
      credit_limit: customer.credit_limit
    });
    setShowEditModal(true);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString();
  };

  const formatCurrency = (amount: number) => {
    return `$${amount.toFixed(2)}`;
  };

  const getStatusClass = (status: string) => {
    switch (status) {
      case 'ACTIVE': return 'status-active';
      case 'SUSPENDED': return 'status-suspended';
      case 'INACTIVE': return 'status-inactive';
      default: return 'status-inactive';
    }
  };

  const columns: Column<CustomerResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'company', header: 'Company' },
    { key: 'phone', header: 'Phone' },
    {
      key: 'status',
      header: 'Status',
      render: (value, row) => (
        <select
          className={`status-pill ${getStatusClass(String(value))}`}
          value={String(value)}
          onChange={(e) => handleStatusUpdate(row.id, e.target.value)}
          disabled={updatingStatus === row.id}
        >
          {CUSTOMER_STATUS_OPTIONS.map(status => (
            <option key={status} value={status}>{status}</option>
          ))}
        </select>
      )
    },
    { key: 'credit_limit', header: 'Credit Limit', render: (value) => formatCurrency(Number(value)) },
    { key: 'total_bookings', header: 'Total Bookings' },
    { key: 'created_at', header: 'Created', render: (value) => formatDate(String(value)) },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button
            className="btn btn-sm"
            onClick={() => navigate(`/customers/${row.id}`)}
          >
            Details
          </button>
          <button
            className="icon-btn"
            onClick={() => openEditModal(row)}
            title="Edit"
          >
            ✏️
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Customers</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn" onClick={() => setShowCreateModal(true)}>
            + New Customer
          </button>
          <button className="btn btn-secondary" onClick={loadCustomers}>
            🔄 Refresh
          </button>
        </div>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="select"
            value={filters.status || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value || undefined }))}
          >
            <option value="">All</option>
            {CUSTOMER_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input
            type="text"
            className="input"
            placeholder="Search by name, email, or company..."
            value={filters.search || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value || undefined }))}
          />
        </div>
      </div>

      <DataTable
        data={customers}
        columns={columns}
        loading={loading}
        error={error}
        emptyMessage="No customers found"
      />

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create New Customer</h2>
            </div>
            <form onSubmit={handleCreate}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.name}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, name: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label required">Email</label>
                  <input
                    type="email"
                    className="form-input"
                    value={createForm.email}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, email: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label required">Phone</label>
                  <input
                    type="tel"
                    className="form-input"
                    value={createForm.phone}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, phone: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Company</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.company || ''}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, company: e.target.value || undefined }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Address</label>
                  <textarea
                    className="form-input form-textarea"
                    value={createForm.address || ''}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, address: e.target.value || undefined }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Credit Limit</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    className="form-input"
                    value={createForm.credit_limit || 5000}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, credit_limit: Number(e.target.value) }))}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn">
                  Create Customer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && editingCustomer && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Customer</h2>
            </div>
            <form onSubmit={handleEdit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.name || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, name: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input
                    type="email"
                    className="form-input"
                    value={editForm.email || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, email: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input
                    type="tel"
                    className="form-input"
                    value={editForm.phone || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, phone: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Company</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.company || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, company: e.target.value || undefined }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Address</label>
                  <textarea
                    className="form-input form-textarea"
                    value={editForm.address || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, address: e.target.value || undefined }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-input"
                    value={editForm.status || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, status: e.target.value as any }))}
                  >
                    {CUSTOMER_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Credit Limit</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    className="form-input"
                    value={editForm.credit_limit || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, credit_limit: e.target.value ? Number(e.target.value) : undefined }))}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn">
                  Update Customer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('successfully') ? 'success' : 'error'}`}>
          {toast}
        </div>
      )}
    </div>
  );
}