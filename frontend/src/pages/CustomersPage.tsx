import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import { get_customers, create_customer, update_customer } from '../api-client';
import type { CustomerResponse, CustomerRequest, CustomerListParams } from '../types';
import { KYC_STATUS_OPTIONS } from '../types';

function CustomersPage() {
  const [customers, setCustomers] = useState<CustomerResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<CustomerListParams>({});
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<CustomerResponse | null>(null);
  const [createForm, setCreateForm] = useState<CustomerRequest>({
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    date_of_birth: ''
  });
  const [editForm, setEditForm] = useState<CustomerRequest | null>(null);
  
  const navigate = useNavigate();

  const loadData = async (params: CustomerListParams = {}) => {
    try {
      setLoading(true);
      setError(null);
      const response = await get_customers(params);
      setCustomers(response.customers);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(filters);
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleFilterChange = (key: keyof CustomerListParams, value: string) => {
    setFilters(prev => ({
      ...prev,
      [key]: value === '' ? undefined : value
    }));
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const newCustomer = await create_customer(createForm);
      setCustomers(prev => [newCustomer, ...prev]);
      setShowCreateModal(false);
      setCreateForm({
        first_name: '',
        last_name: '',
        email: '',
        phone: '',
        date_of_birth: ''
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
      const updated = await update_customer(editingCustomer.id, editForm);
      setCustomers(prev => prev.map(customer => customer.id === updated.id ? updated : customer));
      setShowEditModal(false);
      setEditingCustomer(null);
      setEditForm(null);
      setToast('Customer updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const openEditModal = (customer: CustomerResponse) => {
    setEditingCustomer(customer);
    setEditForm({
      first_name: customer.first_name,
      last_name: customer.last_name,
      email: customer.email,
      phone: customer.phone,
      date_of_birth: customer.date_of_birth,
      ssn: '',
      address_line1: customer.address_line1,
      address_line2: customer.address_line2,
      city: customer.city,
      state: customer.state,
      zip_code: customer.zip_code
    });
    setShowEditModal(true);
  };

  const columns: Column<CustomerResponse>[] = [
    { key: 'customer_number', header: 'Customer #' },
    { key: 'first_name', header: 'First Name' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'email', header: 'Email' },
    { key: 'phone', header: 'Phone' },
    {
      key: 'kyc_status',
      header: 'KYC Status',
      render: (value) => <span className={`pill pill-${value}`}>{String(value)}</span>
    },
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
          <button className="btn btn-sm btn-outline" onClick={() => navigate(`/customers/${row.id}`)}>
            Details
          </button>
          <button className="btn btn-sm btn-outline" onClick={() => openEditModal(row)}>
            Edit
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      {toast && <div className="toast">{toast}</div>}
      
      <div className="page-header">
        <h1 className="page-title">Customers</h1>
        <div className="page-actions">
          <button className="btn btn-outline" onClick={() => loadData(filters)}>
            Refresh
          </button>
          <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
            + New Customer
          </button>
        </div>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input
            type="text"
            className="filter-input"
            placeholder="Search customers..."
            value={filters.search || ''}
            onChange={(e) => handleFilterChange('search', e.target.value)}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">KYC Status</label>
          <select
            className="filter-input"
            value={filters.kyc_status || ''}
            onChange={(e) => handleFilterChange('kyc_status', e.target.value)}
          >
            <option value="">All</option>
            {KYC_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
      </div>

      {error && <div className="error">Error: {error}</div>}

      <DataTable
        data={customers}
        columns={columns}
        loading={loading}
        emptyMessage="No customers found"
      />

      {showCreateModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Create Customer</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">
                    First Name <span className="form-required">*</span>
                  </label>
                  <input
                    type="text"
                    className="form-input"
                    maxLength={50}
                    value={createForm.first_name}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, first_name: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">
                    Last Name <span className="form-required">*</span>
                  </label>
                  <input
                    type="text"
                    className="form-input"
                    maxLength={50}
                    value={createForm.last_name}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, last_name: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">
                    Email <span className="form-required">*</span>
                  </label>
                  <input
                    type="email"
                    className="form-input"
                    maxLength={100}
                    value={createForm.email}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, email: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">
                    Phone <span className="form-required">*</span>
                  </label>
                  <input
                    type="text"
                    className="form-input"
                    maxLength={20}
                    value={createForm.phone}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, phone: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">
                    Date of Birth <span className="form-required">*</span>
                  </label>
                  <input
                    type="date"
                    className="form-input"
                    value={createForm.date_of_birth}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, date_of_birth: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">SSN</label>
                  <input
                    type="text"
                    className="form-input"
                    maxLength={11}
                    placeholder="XXX-XX-XXXX"
                    value={createForm.ssn || ''}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, ssn: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Address Line 1</label>
                  <input
                    type="text"
                    className="form-input"
                    maxLength={100}
                    value={createForm.address_line1 || ''}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, address_line1: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Address Line 2</label>
                  <input
                    type="text"
                    className="form-input"
                    maxLength={100}
                    value={createForm.address_line2 || ''}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, address_line2: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">City</label>
                  <input
                    type="text"
                    className="form-input"
                    maxLength={50}
                    value={createForm.city || ''}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, city: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">State</label>
                  <input
                    type="text"
                    className="form-input"
                    maxLength={2}
                    placeholder="CA"
                    value={createForm.state || ''}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, state: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Zip Code</label>
                  <input
                    type="text"
                    className="form-input"
                    maxLength={10}
                    value={createForm.zip_code || ''}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, zip_code: e.target.value }))}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-outline" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && editForm && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Edit Customer</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleEdit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">
                    First Name <span className="form-required">*</span>
                  </label>
                  <input
                    type="text"
                    className="form-input"
                    maxLength={50}
                    value={editForm.first_name}
                    onChange={(e) => setEditForm(prev => prev ? ({ ...prev, first_name: e.target.value }) : null)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">
                    Last Name <span className="form-required">*</span>
                  </label>
                  <input
                    type="text"
                    className="form-input"
                    maxLength={50}
                    value={editForm.last_name}
                    onChange={(e) => setEditForm(prev => prev ? ({ ...prev, last_name: e.target.value }) : null)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">
                    Email <span className="form-required">*</span>
                  </label>
                  <input
                    type="email"
                    className="form-input"
                    maxLength={100}
                    value={editForm.email}
                    onChange={(e) => setEditForm(prev => prev ? ({ ...prev, email: e.target.value }) : null)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">
                    Phone <span className="form-required">*</span>
                  </label>
                  <input
                    type="text"
                    className="form-input"
                    maxLength={20}
                    value={editForm.phone}
                    onChange={(e) => setEditForm(prev => prev ? ({ ...prev, phone: e.target.value }) : null)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">
                    Date of Birth <span className="form-required">*</span>
                  </label>
                  <input
                    type="date"
                    className="form-input"
                    value={editForm.date_of_birth}
                    onChange={(e) => setEditForm(prev => prev ? ({ ...prev, date_of_birth: e.target.value }) : null)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">SSN</label>
                  <input
                    type="text"
                    className="form-input"
                    maxLength={11}
                    placeholder="XXX-XX-XXXX"
                    value={editForm.ssn || ''}
                    onChange={(e) => setEditForm(prev => prev ? ({ ...prev, ssn: e.target.value }) : null)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Address Line 1</label>
                  <input
                    type="text"
                    className="form-input"
                    maxLength={100}
                    value={editForm.address_line1 || ''}
                    onChange={(e) => setEditForm(prev => prev ? ({ ...prev, address_line1: e.target.value }) : null)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Address Line 2</label>
                  <input
                    type="text"
                    className="form-input"
                    maxLength={100}
                    value={editForm.address_line2 || ''}
                    onChange={(e) => setEditForm(prev => prev ? ({ ...prev, address_line2: e.target.value }) : null)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">City</label>
                  <input
                    type="text"
                    className="form-input"
                    maxLength={50}
                    value={editForm.city || ''}
                    onChange={(e) => setEditForm(prev => prev ? ({ ...prev, city: e.target.value }) : null)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">State</label>
                  <input
                    type="text"
                    className="form-input"
                    maxLength={2}
                    placeholder="CA"
                    value={editForm.state || ''}
                    onChange={(e) => setEditForm(prev => prev ? ({ ...prev, state: e.target.value }) : null)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Zip Code</label>
                  <input
                    type="text"
                    className="form-input"
                    maxLength={10}
                    value={editForm.zip_code || ''}
                    onChange={(e) => setEditForm(prev => prev ? ({ ...prev, zip_code: e.target.value }) : null)}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-outline" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default CustomersPage;