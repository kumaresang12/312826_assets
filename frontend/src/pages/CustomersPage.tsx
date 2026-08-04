import { useState, useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { get_customers, create_customer, update_customer } from '../api-client'
import DataTable from '../components/DataTable'
import type { CustomerResponse, CustomerRequest, CustomerListParams, CustomerStatus, KycStatus, EmploymentType } from '../types'
import { CUSTOMER_STATUS_OPTIONS, KYC_STATUS_OPTIONS, EMPLOYMENT_TYPE_OPTIONS } from '../types'

export default function CustomersPage() {
  const [customers, setCustomers] = useState<CustomerResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [pagination, setPagination] = useState({ page: 1, page_size: 20, total_items: 0, total_pages: 0 })
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editingCustomer, setEditingCustomer] = useState<CustomerResponse | null>(null)
  const [creating, setCreating] = useState(false)
  const [updating, setUpdating] = useState(false)
  const [searchParams, setSearchParams] = useSearchParams()
  const navigate = useNavigate()

  const [filters, setFilters] = useState<CustomerListParams>({
    search: searchParams.get('search') || '',
    status: (searchParams.get('status') as CustomerStatus) || undefined,
    kyc_status: (searchParams.get('kyc_status') as KycStatus) || undefined,
    page: Number(searchParams.get('page')) || 1,
    page_size: 20
  })

  const [createForm, setCreateForm] = useState<CustomerRequest>({
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    date_of_birth: '',
    pan_number: '',
    aadhar_number: '',
    address: '',
    city: '',
    state: '',
    pincode: '',
    annual_income: undefined,
    employment_type: 'salaried',
    employer_name: ''
  })

  const [editForm, setEditForm] = useState<CustomerRequest>({
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    date_of_birth: '',
    pan_number: '',
    aadhar_number: '',
    address: '',
    city: '',
    state: '',
    pincode: '',
    annual_income: undefined,
    employment_type: 'salaried',
    employer_name: ''
  })

  useEffect(() => {
    loadCustomers(filters)
  }, [filters])

  const loadCustomers = async (params: CustomerListParams) => {
    setLoading(true)
    try {
      const response = await get_customers(params)
      setCustomers(response.data)
      setPagination(response.pagination)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleFilterChange = (key: keyof CustomerListParams, value: any) => {
    const newFilters = { ...filters, [key]: value, page: 1 }
    setFilters(newFilters)
    
    const params = new URLSearchParams()
    Object.entries(newFilters).forEach(([k, v]) => {
      if (v !== undefined && v !== '' && v !== null) {
        params.set(k, String(v))
      }
    })
    setSearchParams(params)
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    setCreating(true)
    try {
      const newCustomer = await create_customer(createForm)
      setCustomers([newCustomer, ...customers])
      setShowCreateModal(false)
      setCreateForm({
        first_name: '',
        last_name: '',
        email: '',
        phone: '',
        date_of_birth: '',
        pan_number: '',
        aadhar_number: '',
        address: '',
        city: '',
        state: '',
        pincode: '',
        annual_income: undefined,
        employment_type: 'salaried',
        employer_name: ''
      })
      setToast('Customer created successfully')
    } catch (e) {
      setToast((e as Error).message)
    } finally {
      setCreating(false)
    }
  }

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingCustomer) return
    
    setUpdating(true)
    try {
      const updatedCustomer = await update_customer(editingCustomer.id, editForm)
      setCustomers(customers.map(c => c.id === updatedCustomer.id ? updatedCustomer : c))
      setShowEditModal(false)
      setEditingCustomer(null)
      setToast('Customer updated successfully')
    } catch (e) {
      setToast((e as Error).message)
    } finally {
      setUpdating(false)
    }
  }

  const openEditModal = (customer: CustomerResponse) => {
    setEditingCustomer(customer)
    setEditForm({
      first_name: customer.first_name,
      last_name: customer.last_name,
      email: customer.email,
      phone: customer.phone,
      date_of_birth: customer.date_of_birth,
      pan_number: customer.pan_number,
      aadhar_number: customer.aadhar_number || '',
      address: customer.address || '',
      city: customer.city || '',
      state: customer.state || '',
      pincode: customer.pincode || '',
      annual_income: customer.annual_income,
      employment_type: customer.employment_type || 'salaried',
      employer_name: customer.employer_name || ''
    })
    setShowEditModal(true)
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-GB')
  }

  const formatCurrency = (amount?: number) => {
    if (!amount) return '-'
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR'
    }).format(amount)
  }

  const getBadgeClass = (status: string) => {
    const statusMap: Record<string, string> = {
      active: 'badge-active',
      inactive: 'badge-inactive',
      pending: 'badge-pending',
      verified: 'badge-verified',
      rejected: 'badge-rejected'
    }
    return `badge ${statusMap[status] || 'badge-pending'}`
  }

  const getAvatar = (firstName: string, lastName: string) => {
    return (firstName.charAt(0) + lastName.charAt(0)).toUpperCase()
  }

  const columns = [
    {
      key: 'customer_number' as keyof CustomerResponse,
      header: 'Customer #',
    },
    {
      key: 'first_name' as keyof CustomerResponse,
      header: 'Name',
      render: (_: any, row: CustomerResponse) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div className="avatar">{getAvatar(row.first_name, row.last_name)}</div>
          <span>{row.first_name} {row.last_name}</span>
        </div>
      )
    },
    {
      key: 'email' as keyof CustomerResponse,
      header: 'Email',
    },
    {
      key: 'phone' as keyof CustomerResponse,
      header: 'Phone',
    },
    {
      key: 'kyc_status' as keyof CustomerResponse,
      header: 'KYC Status',
      render: (value: any) => <span className={getBadgeClass(value)}>{value}</span>
    },
    {
      key: 'credit_score' as keyof CustomerResponse,
      header: 'Credit Score',
      render: (value: any) => value || '-'
    },
    {
      key: 'status' as keyof CustomerResponse,
      header: 'Status',
      render: (value: any) => <span className={getBadgeClass(value)}>{value}</span>
    },
    {
      key: 'created_at' as keyof CustomerResponse,
      header: 'Created',
      render: (value: any) => formatDate(value)
    },
    {
      key: 'id' as keyof CustomerResponse,
      header: 'Actions',
      render: (_: any, row: CustomerResponse) => (
        <div className="actions">
          <button className="btn btn-sm btn-secondary" onClick={() => openEditModal(row)}>
            Edit
          </button>
          <button className="btn btn-sm btn-primary" onClick={() => navigate(`/customers/${row.id}`)}>
            View Details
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
          + Add Customer
        </button>
      </div>

      <div className="card">
        <div className="filters">
          <div className="filter-group">
            <label className="filter-label">Search</label>
            <input
              type="text"
              className="input"
              placeholder="Search customers..."
              value={filters.search || ''}
              onChange={(e) => handleFilterChange('search', e.target.value)}
            />
          </div>
          <div className="filter-group">
            <label className="filter-label">Status</label>
            <select
              className="select"
              value={filters.status || ''}
              onChange={(e) => handleFilterChange('status', e.target.value || undefined)}
            >
              <option value="">All</option>
              {CUSTOMER_STATUS_OPTIONS.map(status => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </div>
          <div className="filter-group">
            <label className="filter-label">KYC Status</label>
            <select
              className="select"
              value={filters.kyc_status || ''}
              onChange={(e) => handleFilterChange('kyc_status', e.target.value || undefined)}
            >
              <option value="">All</option>
              {KYC_STATUS_OPTIONS.map(status => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </div>
        </div>

        <DataTable
          data={customers}
          columns={columns}
          loading={loading}
          emptyMessage="No customers found"
        />

        {pagination.total_pages > 1 && (
          <div className="pagination">
            <button
              className="page-btn"
              disabled={pagination.page === 1}
              onClick={() => handleFilterChange('page', pagination.page - 1)}
            >
              Previous
            </button>
            <span className="page-btn active">
              Page {pagination.page} of {pagination.total_pages}
            </span>
            <button
              className="page-btn"
              disabled={pagination.page === pagination.total_pages}
              onClick={() => handleFilterChange('page', pagination.page + 1)}
            >
              Next
            </button>
          </div>
        )}
      </div>

      {showCreateModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Add New Customer</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="modal-body">
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label">First Name *</label>
                    <input
                      type="text"
                      className="form-input"
                      required
                      value={createForm.first_name}
                      onChange={(e) => setCreateForm({...createForm, first_name: e.target.value})}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Last Name *</label>
                    <input
                      type="text"
                      className="form-input"
                      required
                      value={createForm.last_name}
                      onChange={(e) => setCreateForm({...createForm, last_name: e.target.value})}
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Email *</label>
                  <input
                    type="email"
                    className="form-input"
                    required
                    value={createForm.email}
                    onChange={(e) => setCreateForm({...createForm, email: e.target.value})}
                  />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label">Phone *</label>
                    <input
                      type="tel"
                      className="form-input"
                      required
                      value={createForm.phone}
                      onChange={(e) => setCreateForm({...createForm, phone: e.target.value})}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Date of Birth *</label>
                    <input
                      type="date"
                      className="form-input"
                      required
                      value={createForm.date_of_birth}
                      onChange={(e) => setCreateForm({...createForm, date_of_birth: e.target.value})}
                    />
                  </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label">PAN Number *</label>
                    <input
                      type="text"
                      className="form-input"
                      required
                      maxLength={10}
                      value={createForm.pan_number}
                      onChange={(e) => setCreateForm({...createForm, pan_number: e.target.value})}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Aadhar Number</label>
                    <input
                      type="text"
                      className="form-input"
                      maxLength={12}
                      value={createForm.aadhar_number}
                      onChange={(e) => setCreateForm({...createForm, aadhar_number: e.target.value})}
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Employment Type</label>
                  <select
                    className="form-input"
                    value={createForm.employment_type}
                    onChange={(e) => setCreateForm({...createForm, employment_type: e.target.value as EmploymentType})}
                  >
                    {EMPLOYMENT_TYPE_OPTIONS.map(type => (
                      <option key={type} value={type}>{type.replace('_', ' ')}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={creating}>
                  {creating ? 'Creating...' : 'Create Customer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && editingCustomer && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Edit Customer</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleEdit}>
              <div className="modal-body">
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label">First Name *</label>
                    <input
                      type="text"
                      className="form-input"
                      required
                      value={editForm.first_name}
                      onChange={(e) => setEditForm({...editForm, first_name: e.target.value})}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Last Name *</label>
                    <input
                      type="text"
                      className="form-input"
                      required
                      value={editForm.last_name}
                      onChange={(e) => setEditForm({...editForm, last_name: e.target.value})}
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Email *</label>
                  <input
                    type="email"
                    className="form-input"
                    required
                    value={editForm.email}
                    onChange={(e) => setEditForm({...editForm, email: e.target.value})}
                  />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label">Phone *</label>
                    <input
                      type="tel"
                      className="form-input"
                      required
                      value={editForm.phone}
                      onChange={(e) => setEditForm({...editForm, phone: e.target.value})}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Date of Birth *</label>
                    <input
                      type="date"
                      className="form-input"
                      required
                      value={editForm.date_of_birth}
                      onChange={(e) => setEditForm({...editForm, date_of_birth: e.target.value})}
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Employment Type</label>
                  <select
                    className="form-input"
                    value={editForm.employment_type}
                    onChange={(e) => setEditForm({...editForm, employment_type: e.target.value as EmploymentType})}
                  >
                    {EMPLOYMENT_TYPE_OPTIONS.map(type => (
                      <option key={type} value={type}>{type.replace('_', ' ')}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={updating}>
                  {updating ? 'Updating...' : 'Update Customer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${error ? 'toast-error' : 'toast-success'}`}>
          {toast}
          <button onClick={() => setToast(null)} style={{ marginLeft: '1rem' }}>×</button>
        </div>
      )}
    </div>
  )
}