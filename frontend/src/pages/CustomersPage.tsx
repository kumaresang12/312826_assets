import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import DataTable, { Column } from '../components/DataTable'
import { get_customers, create_customer, update_customer } from '../api-client'
import type { CustomerResponse, CustomersListParams, CustomerRequest } from '../types'

export default function CustomersPage() {
  const [customers, setCustomers] = useState<CustomerResponse[]>([]);
  const [filters, setFilters] = useState<CustomersListParams>({});
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<CustomerResponse | null>(null);
  const [form, setForm] = useState<CustomerRequest>({
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    date_of_birth: '',
    ssn: '',
    address: '',
    city: '',
    state: '',
    zip_code: '',
    employer: '',
    job_title: '',
  });
  const [toast, setToast] = useState<string | null>(null);
  const navigate = useNavigate();

  const loadData = async (params: CustomersListParams = {}) => {
    setLoading(true);
    try {
      const data = await get_customers(params);
      setCustomers(data.customers);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(filters);
  }, [filters]);

  const handleFilterChange = (key: keyof CustomersListParams, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value || undefined }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingCustomer) {
        const updated = await update_customer(editingCustomer.id, form);
        setCustomers(prev => prev.map(customer => customer.id === updated.id ? updated : customer));
        setShowEditModal(false);
        setEditingCustomer(null);
        setToast('Customer updated successfully');
      } else {
        const created = await create_customer(form);
        setCustomers(prev => [created, ...prev]);
        setShowCreateModal(false);
        setToast('Customer created successfully');
      }
      setForm({
        first_name: '',
        last_name: '',
        email: '',
        phone: '',
        date_of_birth: '',
        ssn: '',
        address: '',
        city: '',
        state: '',
        zip_code: '',
        employer: '',
        job_title: '',
      });
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const handleEdit = (customer: CustomerResponse) => {
    setEditingCustomer(customer);
    setForm({
      first_name: customer.first_name,
      last_name: customer.last_name,
      email: customer.email,
      phone: customer.phone,
      date_of_birth: customer.date_of_birth,
      ssn: customer.ssn,
      address: customer.address,
      city: customer.city,
      state: customer.state,
      zip_code: customer.zip_code,
      employer: customer.employer,
      job_title: customer.job_title,
    });
    setShowEditModal(true);
  };

  const getInitials = (customer: CustomerResponse) => {
    return (customer.first_name.charAt(0) + customer.last_name.charAt(0)).toUpperCase();
  };

  const columns: Column<CustomerResponse>[] = [
    {
      key: 'full_name',
      header: 'Name',
      render: (_, row) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <div className="avatar">{getInitials(row)}</div>
          {row.full_name}
        </div>
      )
    },
    { key: 'email', header: 'Email' },
    { key: 'phone', header: 'Phone' },
    { key: 'city', header: 'City' },
    { key: 'state', header: 'State' },
    { 
      key: 'created_at', 
      header: 'Created',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-secondary" onClick={() => handleEdit(row)}>
            Edit
          </button>
          <button className="btn btn-secondary" onClick={() => navigate(`/customers/${row.id}`)}>
            Details
          </button>
        </div>
      )
    }
  ];

  return (
    <div className="page">
      <div className="page-header">
        <h1 className="page-title">Customers</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          + New Customer
        </button>
      </div>

      <div className="filters">
        <input 
          type="text" 
          className="input" 
          placeholder="Search customers..."
          value={filters.search || ''}
          onChange={(e) => handleFilterChange('search', e.target.value)}
        />
        <button className="btn btn-secondary" onClick={() => loadData(filters)}>
          Refresh
        </button>
      </div>

      {loading ? (
        <div className="loading">
          <div className="spinner"></div>
        </div>
      ) : (
        <DataTable data={customers} columns={columns} />
      )}

      {(showCreateModal || showEditModal) && (
        <div className="modal-overlay" onClick={() => {
          setShowCreateModal(false);
          setShowEditModal(false);
          setEditingCustomer(null);
        }}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingCustomer ? 'Edit Customer' : 'Create New Customer'}</h2>
            </div>
            <form onSubmit={handleSubmit} className="modal-content">
              <div className="form-group">
                <label className="form-label">First Name *</label>
                <input 
                  type="text" 
                  className="form-input" 
                  required
                  maxLength={50}
                  value={form.first_name}
                  onChange={(e) => setForm(prev => ({ ...prev, first_name: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Last Name *</label>
                <input 
                  type="text" 
                  className="form-input" 
                  required
                  maxLength={50}
                  value={form.last_name}
                  onChange={(e) => setForm(prev => ({ ...prev, last_name: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Email *</label>
                <input 
                  type="email" 
                  className="form-input" 
                  required
                  maxLength={100}
                  value={form.email}
                  onChange={(e) => setForm(prev => ({ ...prev, email: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Phone *</label>
                <input 
                  type="tel" 
                  className="form-input" 
                  required
                  maxLength={15}
                  value={form.phone}
                  onChange={(e) => setForm(prev => ({ ...prev, phone: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Date of Birth *</label>
                <input 
                  type="date" 
                  className="form-input" 
                  required
                  value={form.date_of_birth}
                  onChange={(e) => setForm(prev => ({ ...prev, date_of_birth: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">SSN *</label>
                <input 
                  type="text" 
                  className="form-input" 
                  required
                  maxLength={11}
                  value={form.ssn}
                  onChange={(e) => setForm(prev => ({ ...prev, ssn: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Address</label>
                <input 
                  type="text" 
                  className="form-input" 
                  maxLength={200}
                  value={form.address}
                  onChange={(e) => setForm(prev => ({ ...prev, address: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">City</label>
                <input 
                  type="text" 
                  className="form-input" 
                  maxLength={50}
                  value={form.city}
                  onChange={(e) => setForm(prev => ({ ...prev, city: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">State</label>
                <input 
                  type="text" 
                  className="form-input" 
                  maxLength={2}
                  value={form.state}
                  onChange={(e) => setForm(prev => ({ ...prev, state: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">ZIP Code</label>
                <input 
                  type="text" 
                  className="form-input" 
                  maxLength={10}
                  value={form.zip_code}
                  onChange={(e) => setForm(prev => ({ ...prev, zip_code: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Employer</label>
                <input 
                  type="text" 
                  className="form-input" 
                  maxLength={100}
                  value={form.employer}
                  onChange={(e) => setForm(prev => ({ ...prev, employer: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Job Title</label>
                <input 
                  type="text" 
                  className="form-input" 
                  maxLength={100}
                  value={form.job_title}
                  onChange={(e) => setForm(prev => ({ ...prev, job_title: e.target.value }))}
                />
              </div>
              <div className="form-actions">
                <button 
                  type="button" 
                  className="btn btn-secondary"
                  onClick={() => {
                    setShowCreateModal(false);
                    setShowEditModal(false);
                    setEditingCustomer(null);
                  }}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingCustomer ? 'Update' : 'Create'} Customer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">
          {toast}
          <button onClick={() => setToast(null)}>×</button>
        </div>
      )}
    </div>
  );
}