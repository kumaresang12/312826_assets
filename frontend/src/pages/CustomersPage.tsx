import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { get_customers, create_customer, update_customer } from '../api-client';
import type { CustomerResponse, CustomerListParams, CreateCustomerRequest, UpdateCustomerRequest } from '../types';
import { ACCOUNT_TIER_OPTIONS } from '../types';

export default function CustomersPage() {
  const navigate = useNavigate();
  const [customers, setCustomers] = useState<CustomerResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerResponse | null>(null);

  const [filters, setFilters] = useState<CustomerListParams>({
    page: 1,
    page_size: 20
  });

  const [createForm, setCreateForm] = useState<CreateCustomerRequest>({
    name: '',
    email: '',
    phone: '',
    company: '',
    account_tier: 'bronze'
  });

  const [editForm, setEditForm] = useState<UpdateCustomerRequest | null>(null);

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
      const response = await get_customers(filters);
      setCustomers(response.customers);
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateCustomer = async (e: React.FormEvent) => {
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
        account_tier: 'bronze'
      });
      setToast('Customer created successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleEditCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCustomer || !editForm) return;

    try {
      const updatedCustomer = await update_customer(selectedCustomer.id, editForm);
      setCustomers(customers.map(c => c.id === updatedCustomer.id ? updatedCustomer : c));
      setShowEditModal(false);
      setSelectedCustomer(null);
      setEditForm(null);
      setToast('Customer updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const openEditModal = (customer: CustomerResponse) => {
    setSelectedCustomer(customer);
    setEditForm({
      name: customer.name,
      email: customer.email,
      phone: customer.phone,
      company: customer.company,
      account_tier: customer.account_tier
    });
    setShowEditModal(true);
  };

  const columns: Column<CustomerResponse>[] = [
    {
      key: 'name',
      header: 'Name',
      render: (value, row) => (
        <span className="link" onClick={() => navigate(`/customers/${row.id}`)}>
          {String(value)}
        </span>
      )
    },
    { key: 'email', header: 'Email' },
    { key: 'company', header: 'Company' },
    {
      key: 'account_tier',
      header: 'Account Tier',
      render: (value) => (
        <span className={`badge badge-${String(value)}`}>
          {String(value)}
        </span>
      )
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
      render: (_, row) => (
        <div className="actions">
          <button className="btn btn-sm btn-secondary" onClick={() => openEditModal(row)}>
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
      {error && <div className="error">{error}</div>}
      
      <div className="card">
        <div className="card-header">
          <div className="card-title">Customers</div>
          <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
            + New Customer
          </button>
        </div>
        <div className="card-body">
          <div className="filters">
            <div className="filter-group">
              <label className="filter-label">Search</label>
              <input
                type="text"
                className="input"
                placeholder="Search customers..."
                value={filters.search || ''}
                onChange={(e) => setFilters({ ...filters, search: e.target.value, page: 1 })}
              />
            </div>
            <div className="filter-group">
              <label className="filter-label">Account Tier</label>
              <select
                className="select"
                value={filters.account_tier || ''}
                onChange={(e) => setFilters({ ...filters, account_tier: e.target.value as CustomerResponse['account_tier'] || undefined, page: 1 })}
              >
                <option value="">All</option>
                {ACCOUNT_TIER_OPTIONS.map(tier => (
                  <option key={tier} value={tier}>{tier}</option>
                ))}
              </select>
            </div>
          </div>

          <DataTable data={customers} columns={columns} />
        </div>
      </div>

      {showCreateModal && (
        <div className="modal-backdrop" onClick={(e) => e.target === e.currentTarget && setShowCreateModal(false)}>
          <div className="modal">
            <div className="modal-header">
              <div className="modal-title">Create New Customer</div>
              <button onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <form onSubmit={handleCreateCustomer}>
              <div className="modal-body">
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
                  <label className="form-label">Company *</label>
                  <input
                    type="text"
                    className="form-input"
                    required
                    value={createForm.company}
                    onChange={(e) => setCreateForm({ ...createForm, company: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Account Tier *</label>
                  <select
                    className="form-select"
                    required
                    value={createForm.account_tier}
                    onChange={(e) => setCreateForm({ ...createForm, account_tier: e.target.value as CreateCustomerRequest['account_tier'] })}
                  >
                    {ACCOUNT_TIER_OPTIONS.map(tier => (
                      <option key={tier} value={tier}>{tier}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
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

      {showEditModal && selectedCustomer && editForm && (
        <div className="modal-backdrop" onClick={(e) => e.target === e.currentTarget && setShowEditModal(false)}>
          <div className="modal">
            <div className="modal-header">
              <div className="modal-title">Edit Customer</div>
              <button onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleEditCustomer}>
              <div className="modal-body">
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
                  <label className="form-label">Account Tier</label>
                  <select
                    className="form-select"
                    value={editForm.account_tier || ''}
                    onChange={(e) => setEditForm({ ...editForm, account_tier: e.target.value as UpdateCustomerRequest['account_tier'] })}
                  >
                    {ACCOUNT_TIER_OPTIONS.map(tier => (
                      <option key={tier} value={tier}>{tier}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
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