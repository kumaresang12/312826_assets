import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { get_customers, create_customer, update_customer } from '../api-client';
import type { CustomerResponse, CustomerListParams, CustomerCreateRequest, CustomerUpdateRequest, CustomerTier } from '../types';
import { CUSTOMER_TIER_OPTIONS } from '../types';

export default function CustomersPage() {
  const [customers, setCustomers] = useState<CustomerResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<CustomerListParams>({});
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerResponse | null>(null);
  const [createForm, setCreateForm] = useState<CustomerCreateRequest>({
    name: '',
    email: '',
    company: '',
    tier: 'Standard'
  });
  const [editForm, setEditForm] = useState<CustomerUpdateRequest | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const loadCustomers = async (params: CustomerListParams = filters) => {
    try {
      setError(null);
      const response = await get_customers(params);
      setCustomers(response.customers);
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

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await create_customer(createForm);
      setShowCreateModal(false);
      setCreateForm({
        name: '',
        email: '',
        company: '',
        tier: 'Standard'
      });
      loadCustomers();
      setToast('Customer created successfully');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCustomer || !editForm) return;
    setSubmitting(true);
    try {
      const updated = await update_customer(selectedCustomer.id, editForm);
      setCustomers(prev => prev.map(c => c.id === updated.id ? updated : c));
      setShowEditModal(false);
      setSelectedCustomer(null);
      setEditForm(null);
      setToast('Customer updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditClick = (customer: CustomerResponse) => {
    setSelectedCustomer(customer);
    setEditForm({
      name: customer.name,
      email: customer.email,
      phone: customer.phone,
      company: customer.company,
      department: customer.department,
      title: customer.title,
      tier: customer.tier,
      contract_type: customer.contract_type,
      industry: customer.industry,
      annual_revenue: customer.annual_revenue,
      health_score: customer.health_score
    });
    setShowEditModal(true);
  };

  const getHealthScoreClass = (score: number) => {
    if (score >= 71) return 'health-score-high';
    if (score >= 31) return 'health-score-medium';
    return 'health-score-low';
  };

  const columns: Column<CustomerResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'company', header: 'Company' },
    { 
      key: 'tier', 
      header: 'Tier',
      render: (value) => <span className={`pill pill-${String(value).toLowerCase()}`}>{String(value)}</span>
    },
    { key: 'total_tickets', header: 'Total Tickets' },
    { key: 'open_tickets', header: 'Open Tickets' },
    { 
      key: 'health_score', 
      header: 'Health Score',
      render: (value) => (
        <span className={`health-score ${getHealthScoreClass(Number(value))}`}>
          {Number(value)}%
        </span>
      )
    },
    { 
      key: 'created_at', 
      header: 'Created',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, customer) => (
        <div className="actions">
          <button 
            className="btn btn-sm btn-secondary" 
            onClick={() => handleEditClick(customer)}
          >
            Edit
          </button>
        </div>
      )
    }
  ];

  if (loading) return <div className="loading">Loading customers...</div>;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Customers</h1>
        <p className="page-description">Manage customer profiles and account information</p>
      </div>

      {error && <div className="error">Error: {error}</div>}

      <div className="page-actions">
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          + New Customer
        </button>
        <button className="btn btn-secondary" onClick={() => loadCustomers()}>
          Refresh
        </button>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Tier</label>
          <select 
            className="filter-select"
            value={filters.tier || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, tier: e.target.value || undefined }))}
          >
            <option value="">All</option>
            {CUSTOMER_TIER_OPTIONS.map(tier => (
              <option key={tier} value={tier}>{tier}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input 
            type="text" 
            className="filter-input"
            placeholder="Search customers"
            value={filters.search || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value || undefined }))}
          />
        </div>
      </div>

      <DataTable 
        data={customers} 
        columns={columns} 
        emptyMessage="No customers found"
      />

      {showCreateModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Create New Customer</h3>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="form-group">
                <label className="form-label">Name *</label>
                <input 
                  type="text" 
                  className="form-input" 
                  required
                  maxLength={200}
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
                  maxLength={255}
                  value={createForm.email}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, email: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Phone</label>
                <input 
                  type="text" 
                  className="form-input"
                  maxLength={50}
                  value={createForm.phone || ''}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, phone: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Company *</label>
                <input 
                  type="text" 
                  className="form-input" 
                  required
                  maxLength={200}
                  value={createForm.company}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, company: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Department</label>
                <input 
                  type="text" 
                  className="form-input"
                  maxLength={100}
                  value={createForm.department || ''}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, department: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Title</label>
                <input 
                  type="text" 
                  className="form-input"
                  maxLength={100}
                  value={createForm.title || ''}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, title: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Tier *</label>
                <select 
                  className="form-select" 
                  required
                  value={createForm.tier}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, tier: e.target.value as CustomerTier }))}
                >
                  {CUSTOMER_TIER_OPTIONS.map(tier => (
                    <option key={tier} value={tier}>{tier}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Contract Type</label>
                <input 
                  type="text" 
                  className="form-input"
                  maxLength={100}
                  value={createForm.contract_type || ''}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, contract_type: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Industry</label>
                <input 
                  type="text" 
                  className="form-input"
                  maxLength={100}
                  value={createForm.industry || ''}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, industry: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Annual Revenue</label>
                <input 
                  type="number" 
                  className="form-input"
                  min="0"
                  step="0.01"
                  value={createForm.annual_revenue || ''}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, annual_revenue: Number(e.target.value) || undefined }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Health Score (0-100)</label>
                <input 
                  type="number" 
                  className="form-input"
                  min="0"
                  max="100"
                  value={createForm.health_score || ''}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, health_score: Number(e.target.value) || undefined }))}
                />
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Creating...' : 'Create Customer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && selectedCustomer && editForm && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Edit Customer</h3>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="form-group">
                <label className="form-label">Name</label>
                <input 
                  type="text" 
                  className="form-input"
                  maxLength={200}
                  value={editForm.name || ''}
                  onChange={(e) => setEditForm(prev => ({ ...prev!, name: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Email</label>
                <input 
                  type="email" 
                  className="form-input"
                  maxLength={255}
                  value={editForm.email || ''}
                  onChange={(e) => setEditForm(prev => ({ ...prev!, email: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Phone</label>
                <input 
                  type="text" 
                  className="form-input"
                  maxLength={50}
                  value={editForm.phone || ''}
                  onChange={(e) => setEditForm(prev => ({ ...prev!, phone: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Company</label>
                <input 
                  type="text" 
                  className="form-input"
                  maxLength={200}
                  value={editForm.company || ''}
                  onChange={(e) => setEditForm(prev => ({ ...prev!, company: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Department</label>
                <input 
                  type="text" 
                  className="form-input"
                  maxLength={100}
                  value={editForm.department || ''}
                  onChange={(e) => setEditForm(prev => ({ ...prev!, department: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Title</label>
                <input 
                  type="text" 
                  className="form-input"
                  maxLength={100}
                  value={editForm.title || ''}
                  onChange={(e) => setEditForm(prev => ({ ...prev!, title: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Tier</label>
                <select 
                  className="form-select"
                  value={editForm.tier || ''}
                  onChange={(e) => setEditForm(prev => ({ ...prev!, tier: e.target.value as CustomerTier || undefined }))}
                >
                  <option value="">Select tier</option>
                  {CUSTOMER_TIER_OPTIONS.map(tier => (
                    <option key={tier} value={tier}>{tier}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Contract Type</label>
                <input 
                  type="text" 
                  className="form-input"
                  maxLength={100}
                  value={editForm.contract_type || ''}
                  onChange={(e) => setEditForm(prev => ({ ...prev!, contract_type: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Industry</label>
                <input 
                  type="text" 
                  className="form-input"
                  maxLength={100}
                  value={editForm.industry || ''}
                  onChange={(e) => setEditForm(prev => ({ ...prev!, industry: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Annual Revenue</label>
                <input 
                  type="number" 
                  className="form-input"
                  min="0"
                  step="0.01"
                  value={editForm.annual_revenue || ''}
                  onChange={(e) => setEditForm(prev => ({ ...prev!, annual_revenue: Number(e.target.value) || undefined }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Health Score (0-100)</label>
                <input 
                  type="number" 
                  className="form-input"
                  min="0"
                  max="100"
                  value={editForm.health_score || ''}
                  onChange={(e) => setEditForm(prev => ({ ...prev!, health_score: Number(e.target.value) || undefined }))}
                />
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Updating...' : 'Update Customer'}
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