import { useState, useEffect } from 'react'
import { get_customers, create_customer, update_customer } from '../api-client'
import DataTable from '../components/DataTable'
import type { CustomerResponse, CustomerRequest, CustomerUpdateRequest, CustomerListParams } from '../types'
import { GENDER_OPTIONS, MARITAL_STATUS_OPTIONS, KYC_STATUS_OPTIONS } from '../types'

export default function CustomersPage() {
  const [customers, setCustomers] = useState<CustomerResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editingCustomer, setEditingCustomer] = useState<CustomerResponse | null>(null)
  const [filters, setFilters] = useState<CustomerListParams>({})
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null)
  
  const [createForm, setCreateForm] = useState<CustomerRequest>({
    full_name: '',
    email: '',
    phone: '',
    date_of_birth: '',
    pan_number: ''
  })
  
  const [editForm, setEditForm] = useState<CustomerUpdateRequest | null>(null)

  useEffect(() => {
    loadCustomers()
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 5000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const loadCustomers = async () => {
    try {
      setLoading(true)
      const data = await get_customers(filters)
      setCustomers(data.customers)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleSearchChange = (value: string) => {
    if (searchDebounce) {
      clearTimeout(searchDebounce)
    }
    
    const timer = setTimeout(() => {
      setFilters({ ...filters, search: value || undefined })
    }, 500)
    
    setSearchDebounce(timer)
  }

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newCustomer = await create_customer(createForm)
      setCustomers([newCustomer, ...customers])
      setShowCreateModal(false)
      setCreateForm({
        full_name: '',
        email: '',
        phone: '',
        date_of_birth: '',
        pan_number: ''
      })
      setToast('Customer created successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingCustomer || !editForm) return
    
    try {
      const updatedCustomer = await update_customer(editingCustomer.id, editForm)
      setCustomers(customers.map(customer => customer.id === updatedCustomer.id ? updatedCustomer : customer))
      setShowEditModal(false)
      setEditingCustomer(null)
      setEditForm(null)
      setToast('Customer updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const openEditModal = (customer: CustomerResponse) => {
    setEditingCustomer(customer)
    setEditForm({
      full_name: customer.full_name,
      email: customer.email,
      phone: customer.phone,
      gender: customer.gender as any,
      marital_status: customer.marital_status as any,
      current_address: customer.current_address,
      permanent_address: customer.permanent_address,
      city: customer.city,
      state: customer.state,
      pincode: customer.pincode,
      kyc_status: customer.kyc_status
    })
    setShowEditModal(true)
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-IN')
  }

  const columns = [
    { key: 'customer_number' as keyof CustomerResponse, header: 'Customer #' },
    { key: 'full_name' as keyof CustomerResponse, header: 'Full Name' },
    { key: 'email' as keyof CustomerResponse, header: 'Email' },
    { key: 'phone' as keyof CustomerResponse, header: 'Phone' },
    { 
      key: 'kyc_status' as keyof CustomerResponse, 
      header: 'KYC Status',
      render: (value: any) => <span className={`status-badge status-${value}`}>{value.replace('_', ' ')}</span>
    },
    { key: 'total_applications' as keyof CustomerResponse, header: 'Applications' },
    { key: 'active_loans' as keyof CustomerResponse, header: 'Active Loans' },
    { 
      key: 'created_at' as keyof CustomerResponse, 
      header: 'Created',
      render: (value: any) => formatDate(value)
    },
    {
      key: 'id' as keyof CustomerResponse,
      header: 'Actions',
      render: (_value: any, row: CustomerResponse) => (
        <div className="actions">
          <button className="btn btn-outline" onClick={() => openEditModal(row)}>
            Edit
          </button>
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Customers</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          + New Customer
        </button>
      </div>

      <div className="filters">
        <div className="form-group">
          <label className="form-label">Search</label>
          <input
            type="text"
            className="form-control"
            placeholder="Search customers..."
            onChange={(e) => handleSearchChange(e.target.value)}
          />
        </div>
        <div className="form-group">
          <label className="form-label">KYC Status</label>
          <select 
            className="form-control"
            value={filters.kyc_status?.[0] || ''}
            onChange={(e) => setFilters({ ...filters, kyc_status: e.target.value ? [e.target.value] : undefined })}
          >
            <option value="">All Statuses</option>
            {KYC_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status.replace('_', ' ')}</option>
            ))}
          </select>
        </div>
      </div>

      <DataTable 
        data={customers}
        columns={columns}
        loading={loading}
        emptyMessage="No customers found. Create your first customer."
      />

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create Customer</h2>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="modal-body">
                <div className="form-grid form-grid-2">
                  <div className="form-group">
                    <label className="form-label">Full Name *</label>
                    <input
                      type="text"
                      className="form-control"
                      value={createForm.full_name}
                      onChange={(e) => setCreateForm({ ...createForm, full_name: e.target.value })}
                      maxLength={100}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Email *</label>
                    <input
                      type="email"
                      className="form-control"
                      value={createForm.email}
                      onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })}
                      maxLength={100}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Phone *</label>
                    <input
                      type="text"
                      className="form-control"
                      value={createForm.phone}
                      onChange={(e) => setCreateForm({ ...createForm, phone: e.target.value })}
                      pattern="[0-9]{10}"
                      maxLength={10}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Date of Birth *</label>
                    <input
                      type="date"
                      className="form-control"
                      value={createForm.date_of_birth}
                      onChange={(e) => setCreateForm({ ...createForm, date_of_birth: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Gender</label>
                    <select
                      className="form-control"
                      value={createForm.gender || ''}
                      onChange={(e) => setCreateForm({ ...createForm, gender: e.target.value as any })}
                    >
                      <option value="">Select gender</option>
                      {GENDER_OPTIONS.map(gender => (
                        <option key={gender} value={gender}>{gender}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">PAN Number *</label>
                    <input
                      type="text"
                      className="form-control"
                      value={createForm.pan_number}
                      onChange={(e) => setCreateForm({ ...createForm, pan_number: e.target.value.toUpperCase() })}
                      pattern="[A-Z]{5}[0-9]{4}[A-Z]{1}"
                      maxLength={10}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Aadhaar Number</label>
                    <input
                      type="text"
                      className="form-control"
                      value={createForm.aadhaar_number || ''}
                      onChange={(e) => setCreateForm({ ...createForm, aadhaar_number: e.target.value })}
                      pattern="[0-9]{12}"
                      maxLength={12}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Marital Status</label>
                    <select
                      className="form-control"
                      value={createForm.marital_status || ''}
                      onChange={(e) => setCreateForm({ ...createForm, marital_status: e.target.value as any })}
                    >
                      <option value="">Select status</option>
                      {MARITAL_STATUS_OPTIONS.map(status => (
                        <option key={status} value={status}>{status}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Current Address</label>
                  <textarea
                    className="form-control"
                    value={createForm.current_address || ''}
                    onChange={(e) => setCreateForm({ ...createForm, current_address: e.target.value })}
                    rows={2}
                    maxLength={500}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Permanent Address</label>
                  <textarea
                    className="form-control"
                    value={createForm.permanent_address || ''}
                    onChange={(e) => setCreateForm({ ...createForm, permanent_address: e.target.value })}
                    rows={2}
                    maxLength={500}
                  />
                </div>
                <div className="form-grid form-grid-2">
                  <div className="form-group">
                    <label className="form-label">City</label>
                    <input
                      type="text"
                      className="form-control"
                      value={createForm.city || ''}
                      onChange={(e) => setCreateForm({ ...createForm, city: e.target.value })}
                      maxLength={100}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">State</label>
                    <input
                      type="text"
                      className="form-control"
                      value={createForm.state || ''}
                      onChange={(e) => setCreateForm({ ...createForm, state: e.target.value })}
                      maxLength={100}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Pincode</label>
                    <input
                      type="text"
                      className="form-control"
                      value={createForm.pincode || ''}
                      onChange={(e) => setCreateForm({ ...createForm, pincode: e.target.value })}
                      pattern="[0-9]{6}"
                      maxLength={6}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-outline" onClick={() => setShowCreateModal(false)}>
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

      {showEditModal && editForm && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Customer</h2>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form-grid form-grid-2">
                  <div className="form-group">
                    <label className="form-label">Full Name</label>
                    <input
                      type="text"
                      className="form-control"
                      value={editForm.full_name || ''}
                      onChange={(e) => setEditForm({ ...editForm, full_name: e.target.value })}
                      maxLength={100}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Email</label>
                    <input
                      type="email"
                      className="form-control"
                      value={editForm.email || ''}
                      onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                      maxLength={100}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Phone</label>
                    <input
                      type="text"
                      className="form-control"
                      value={editForm.phone || ''}
                      onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                      pattern="[0-9]{10}"
                      maxLength={10}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Gender</label>
                    <select
                      className="form-control"
                      value={editForm.gender || ''}
                      onChange={(e) => setEditForm({ ...editForm, gender: e.target.value as any })}
                    >
                      <option value="">Select gender</option>
                      {GENDER_OPTIONS.map(gender => (
                        <option key={gender} value={gender}>{gender}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Marital Status</label>
                    <select
                      className="form-control"
                      value={editForm.marital_status || ''}
                      onChange={(e) => setEditForm({ ...editForm, marital_status: e.target.value as any })}
                    >
                      <option value="">Select status</option>
                      {MARITAL_STATUS_OPTIONS.map(status => (
                        <option key={status} value={status}>{status}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">KYC Status</label>
                    <select
                      className="form-control"
                      value={editForm.kyc_status || ''}
                      onChange={(e) => setEditForm({ ...editForm, kyc_status: e.target.value as any })}
                    >
                      <option value="">Select KYC status</option>
                      {KYC_STATUS_OPTIONS.map(status => (
                        <option key={status} value={status}>{status.replace('_', ' ')}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Current Address</label>
                  <textarea
                    className="form-control"
                    value={editForm.current_address || ''}
                    onChange={(e) => setEditForm({ ...editForm, current_address: e.target.value })}
                    rows={2}
                    maxLength={500}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Permanent Address</label>
                  <textarea
                    className="form-control"
                    value={editForm.permanent_address || ''}
                    onChange={(e) => setEditForm({ ...editForm, permanent_address: e.target.value })}
                    rows={2}
                    maxLength={500}
                  />
                </div>
                <div className="form-grid form-grid-2">
                  <div className="form-group">
                    <label className="form-label">City</label>
                    <input
                      type="text"
                      className="form-control"
                      value={editForm.city || ''}
                      onChange={(e) => setEditForm({ ...editForm, city: e.target.value })}
                      maxLength={100}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">State</label>
                    <input
                      type="text"
                      className="form-control"
                      value={editForm.state || ''}
                      onChange={(e) => setEditForm({ ...editForm, state: e.target.value })}
                      maxLength={100}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Pincode</label>
                    <input
                      type="text"
                      className="form-control"
                      value={editForm.pincode || ''}
                      onChange={(e) => setEditForm({ ...editForm, pincode: e.target.value })}
                      pattern="[0-9]{6}"
                      maxLength={6}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-outline" onClick={() => setShowEditModal(false)}>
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
        <div className={`toast ${error ? 'toast-error' : 'toast-success'}`}>
          {toast}
        </div>
      )}
    </div>
  )
}