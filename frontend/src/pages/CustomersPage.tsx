import React, { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { get_customers, create_customer, update_customer } from '../api-client';
import { CustomerResponse, CustomerCreateRequest, CustomerUpdateRequest, CustomerListParams, CUSTOMER_TIER_OPTIONS, CUSTOMER_STATUS_OPTIONS } from '../types';

export default function CustomersPage() {
  const [customers, setCustomers] = useState<CustomerResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<CustomerListParams>({});
  const [pagination, setPagination] = useState({ page: 1, page_size: 20, total: 0 });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerResponse | null>(null);
  const [createForm, setCreateForm] = useState<CustomerCreateRequest>({
    name: '',
    email: '',
    tier: 'standard'
  });
  const [editForm, setEditForm] = useState<CustomerUpdateRequest>({});
  const [submitting, setSubmitting] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const loadData = async (params: CustomerListParams = {}) => {
    setLoading(true);
    setError(null);
    try {
      const response = await get_customers({ ...params, page: pagination.page, page_size: pagination.page_size });
      setCustomers(response.customers);
      setPagination(prev => ({ ...prev, total: response.total }));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(filters);
  }, [filters, pagination.page]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const newCustomer = await create_customer(createForm);
      setCustomers(prev => [newCustomer, ...prev]);
      setShowCreateModal(false);
      setCreateForm({
        name: '',
        email: '',
        tier: 'standard'
      });
      setToast('Customer created successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCustomer) return;
    setSubmitting(true);
    try {
      const updatedCustomer = await update_customer(selectedCustomer.id, editForm);
      setCustomers(prev => prev.map(c => c.id === updatedCustomer.id ? updatedCustomer : c));
      setShowEditModal(false);
      setSelectedCustomer(null);
      setEditForm({});
      setToast('Customer updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleTierChange = async (customer: CustomerResponse, newTier: string) => {
    setUpdatingId(customer.id);
    try {
      const updatedCustomer = await update_customer(customer.id, { tier: newTier as any });
      setCustomers(prev => prev.map(c => c.id === updatedCustomer.id ? updatedCustomer : c));
      setToast('Tier updated');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setUpdatingId(null);
    }
  };

  const openEditModal = (customer: CustomerResponse) => {
    setSelectedCustomer(customer);
    setEditForm({
      name: customer.name,
      company: customer.company,
      tier: customer.tier,
      phone: customer.phone,
      status: customer.status
    });
    setShowEditModal(true);
  };

  const columns: Column<CustomerResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'company', header: 'Company', render: (value) => String(value || '-') },
    { key: 'email', header: 'Email' },
    {
      key: 'tier',
      header: 'Tier',
      render: (value, row) => (
        <select
          value={String(value)}
          onChange={(e) => handleTierChange(row, e.target.value)}
          className="form-select"
          disabled={updatingId === row.id}
        >
          {CUSTOMER_TIER_OPTIONS.map(tier => (
            <option key={tier} value={tier}>{tier}</option>
          ))}
        </select>
      )
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => <span className={`badge badge-${value}`}>{String(value)}</span>
    },
    { key: 'total_tickets', header: 'Total Tickets' },
    { key: 'open_tickets', header: 'Open Tickets' },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (value, row) => (
        <div className="action-buttons">
          <button
            onClick={() => openEditModal(row)}
            className="btn btn-sm btn-secondary"
          >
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
        <div className="action-buttons">
          <button onClick={() => loadData(filters)} className="btn btn-secondary">
            Refresh
          </button>
          <button onClick={() => setShowCreateModal(true)} className="btn btn-primary">
            + New Customer
          </button>
        </div>
      </div>

      <div className="filter-section">
        <div className="filter-header">
          <h3 className="filter-title">Filters</h3>
        </div>
        <div className="filter-grid">
          <div className="form-group">
            <label className="form-label">Search</label>
            <input
              type="text"
              className="form-input"
              value={filters.search || ''}
              onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
              placeholder="Search customers..."
            />
          </div>
          <div className="form-group">
            <label className="form-label">Tier</label>
            <select
              className="form-select"
              value={filters.tier || ''}
              onChange={(e) => setFilters(prev => ({ ...prev, tier: e.target.value as any || undefined }))}
            >
              <option value="">All</option>
              {CUSTOMER_TIER_OPTIONS.map(tier => (
                <option key={tier} value={tier}>{tier}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Status</label>
            <select
              className="form-select"
              value={filters.status || ''}
              onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value as any || undefined }))}
            >
              <option value="">All</option>
              {CUSTOMER_STATUS_OPTIONS.map(status => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </div>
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
              <button onClick={() => setShowCreateModal(false)} className="modal-close">&times;</button>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="form-group">
                <label className="form-label">Name *</label>
                <input
                  type="text"
                  className="form-input"
                  required
                  value={createForm.name}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, name: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Email *</label>
                <input
                  type="email"
                  className="form-input"
                  required
                  value={createForm.email}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, email: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Company</label>
                <input
                  type="text"
                  className="form-input"
                  value={createForm.company || ''}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, company: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Tier *</label>
                <select
                  className="form-select"
                  required
                  value={createForm.tier}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, tier: e.target.value as any }))}
                >
                  {CUSTOMER_TIER_OPTIONS.map(tier => (
                    <option key={tier} value={tier}>{tier}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Phone</label>
                <input
                  type="text"
                  className="form-input"
                  value={createForm.phone || ''}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, phone: e.target.value }))}
                />
              </div>
              <div className="modal-footer">
                <button type="button" onClick={() => setShowCreateModal(false)} className="btn btn-secondary">
                  Cancel
                </button>
                <button type="submit" disabled={submitting} className="btn btn-primary">
                  {submitting ? 'Creating...' : 'Create Customer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && selectedCustomer && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Edit Customer</h2>
              <button onClick={() => setShowEditModal(false)} className="modal-close">&times;</button>
            </div>
            <form onSubmit={handleEditSubmit}>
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
                <label className="form-label">Company</label>
                <input
                  type="text"
                  className="form-input"
                  value={editForm.company || ''}
                  onChange={(e) => setEditForm(prev => ({ ...prev, company: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Tier</label>
                <select
                  className="form-select"
                  value={editForm.tier || ''}
                  onChange={(e) => setEditForm(prev => ({ ...prev, tier: e.target.value as any }))}
                >
                  {CUSTOMER_TIER_OPTIONS.map(tier => (
                    <option key={tier} value={tier}>{tier}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Phone</label>
                <input
                  type="text"
                  className="form-input"
                  value={editForm.phone || ''}
                  onChange={(e) => setEditForm(prev => ({ ...prev, phone: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select
                  className="form-select"
                  value={editForm.status || ''}
                  onChange={(e) => setEditForm(prev => ({ ...prev, status: e.target.value as any }))}
                >
                  {CUSTOMER_STATUS_OPTIONS.map(status => (
                    <option key={status} value={status}>{status}</option>
                  ))}
                </select>
              </div>
              <div className="modal-footer">
                <button type="button" onClick={() => setShowEditModal(false)} className="btn btn-secondary">
                  Cancel
                </button>
                <button type="submit" disabled={submitting} className="btn btn-primary">
                  {submitting ? 'Updating...' : 'Update Customer'}
                </button>
              </div>
            </form>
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