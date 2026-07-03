import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { get_customers, create_customer, update_customer, delete_customer } from '../api-client';
import type { 
  CustomerResponse, 
  CustomerRequest, 
  CustomerUpdateRequest, 
  CustomerListParams,
  CustomerStatus
} from '../types';
import { CUSTOMER_STATUS_OPTIONS } from '../types';

export default function CustomersPage() {
  const [customers, setCustomers] = useState<CustomerResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<CustomerResponse | null>(null);
  const [filters, setFilters] = useState<CustomerListParams>({});
  const [createForm, setCreateForm] = useState<CustomerRequest>({
    name: '',
    email: '',
    phone: '',
    address: '',
  });
  const [editForm, setEditForm] = useState<CustomerUpdateRequest | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadCustomers = async (params: CustomerListParams = {}) => {
    setLoading(true);
    setError(null);
    try {
      const response = await get_customers(params);
      setCustomers(response.customers);
    } catch (err) {
      setError((err as Error).message);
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

  const handleSearchChange = (search: string) => {
    if (debounce) clearTimeout(debounce);
    const timer = setTimeout(() => {
      setFilters(prev => ({ ...prev, search: search || undefined }));
    }, 300);
    setDebounce(timer);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const newCustomer = await create_customer(createForm);
      setCustomers(prev => [newCustomer, ...prev]);
      setShowCreateModal(false);
      setCreateForm({
        name: '',
        email: '',
        phone: '',
        address: '',
      });
      setToast('Customer created successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCustomer || !editForm) return;
    
    try {
      const updatedCustomer = await update_customer(editingCustomer.id, editForm);
      setCustomers(prev => prev.map(customer => 
        customer.id === editingCustomer.id ? updatedCustomer : customer
      ));
      setShowEditModal(false);
      setEditingCustomer(null);
      setEditForm(null);
      setToast('Customer updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this customer?')) return;
    
    try {
      await delete_customer(id);
      setCustomers(prev => prev.filter(customer => customer.id !== id));
      setToast('Customer deleted successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const openEditModal = (customer: CustomerResponse) => {
    setEditingCustomer(customer);
    setEditForm({
      name: customer.name,
      phone: customer.phone,
      address: customer.address,
      status: customer.status,
    });
    setShowEditModal(true);
  };

  const getStatusClassName = (status: CustomerStatus) => {
    return `status-pill status-${status.toLowerCase()}`;
  };

  const columns: Column<CustomerResponse>[] = [
    {
      key: 'name',
      header: 'Name',
      render: (value) => <span className="link">{value}</span>
    },
    {
      key: 'email',
      header: 'Email'
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => (
        <span className={getStatusClassName(value as CustomerStatus)}>
          {value as string}
        </span>
      )
    },
    {
      key: 'total_orders',
      header: 'Orders'
    },
    {
      key: 'total_spent',
      header: 'Total Spent',
      render: (value) => <span className="currency">{Number(value).toFixed(2)}</span>
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => new Date(value as string).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button
            onClick={() => openEditModal(row)}
            className="btn btn-sm btn-secondary"
          >
            Edit
          </button>
          <button
            onClick={() => handleDelete(row.id)}
            className="btn btn-sm btn-danger"
          >
            Delete
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Customers</h1>
        <button 
          onClick={() => setShowCreateModal(true)}
          className="btn btn-primary"
        >
          + Add Customer
        </button>
      </div>

      <div className="filters">
        <div className="form-group">
          <label className="form-label">Search</label>
          <input
            type="text"
            placeholder="Search by name or email"
            onChange={(e) => handleSearchChange(e.target.value)}
            className="form-input"
          />
        </div>

        <div className="form-group">
          <label className="form-label">Status</label>
          <select
            value={filters.status || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value as CustomerStatus || undefined }))}
            className="form-select"
          >
            <option value="">All</option>
            {CUSTOMER_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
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
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Create Customer</h2>
            </div>
            <form onSubmit={handleCreate}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Name *</label>
                    <input
                      type="text"
                      value={createForm.name}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, name: e.target.value }))}
                      className="form-input"
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Email *</label>
                    <input
                      type="email"
                      value={createForm.email}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, email: e.target.value }))}
                      className="form-input"
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Phone</label>
                    <input
                      type="tel"
                      value={createForm.phone || ''}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, phone: e.target.value }))}
                      className="form-input"
                    />
                  </div>

                  <div className="form-group full">
                    <label className="form-label">Address</label>
                    <textarea
                      value={createForm.address || ''}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, address: e.target.value }))}
                      className="form-textarea"
                      rows={3}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="btn btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create Customer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && editingCustomer && editForm && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Edit Customer</h2>
            </div>
            <form onSubmit={handleEdit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Name</label>
                    <input
                      type="text"
                      value={editForm.name || ''}
                      onChange={(e) => setEditForm(prev => ({ ...prev!, name: e.target.value }))}
                      className="form-input"
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Phone</label>
                    <input
                      type="tel"
                      value={editForm.phone || ''}
                      onChange={(e) => setEditForm(prev => ({ ...prev!, phone: e.target.value }))}
                      className="form-input"
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select
                      value={editForm.status || ''}
                      onChange={(e) => setEditForm(prev => ({ ...prev!, status: e.target.value as CustomerStatus }))}
                      className="form-select"
                    >
                      {CUSTOMER_STATUS_OPTIONS.map(status => (
                        <option key={status} value={status}>{status}</option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group full">
                    <label className="form-label">Address</label>
                    <textarea
                      value={editForm.address || ''}
                      onChange={(e) => setEditForm(prev => ({ ...prev!, address: e.target.value }))}
                      className="form-textarea"
                      rows={3}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  className="btn btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update Customer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">
          {toast}
        </div>
      )}
    </div>
  );
}