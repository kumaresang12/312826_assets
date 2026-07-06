import { useState, useEffect } from 'react'
import DataTable from '../components/DataTable'
import { get_customers, create_customer, update_customer } from '../api-client'
import type { CustomerResponse, CustomerRequest, CustomerListParams } from '../types'
import { CUSTOMER_STATUS_OPTIONS, EMPLOYMENT_TYPE_OPTIONS } from '../types'

export default function CustomersPage() {
  const [customers, setCustomers] = useState<CustomerResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [filters, setFilters] = useState<CustomerListParams>({})
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editingCustomer, setEditingCustomer] = useState<CustomerResponse | null>(null)
  const [form, setForm] = useState<CustomerRequest>({
    name: '',
    email: '',
    phone: '',
    pan_number: '',
    aadhaar_number: '',
    date_of_birth: '',
    annual_income: 0,
    employment_type: 'salaried'
  })

  const loadCustomers = async (params: CustomerListParams = {}) => {
    try {
      setLoading(true)
      const data = await get_customers(params)
      setCustomers(data.items)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadCustomers(filters)
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleFilterChange = (key: keyof CustomerListParams, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value || undefined }))
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newCustomer = await create_customer(form)
      setCustomers(prev => [newCustomer, ...prev])
      setShowCreateModal(false)
      setForm({
        name: '',
        email: '',
        phone: '',
        pan_number: '',
        aadhaar_number: '',
        date_of_birth: '',
        annual_income: 0,
        employment_type: 'salaried'
      })
      setToast('Customer created successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingCustomer) return
    try {
      const updatedCustomer = await update_customer(editingCustomer.id, form)
      setCustomers(prev => prev.map(c => c.id === updatedCustomer.id ? updatedCustomer : c))
      setShowEditModal(false)
      setEditingCustomer(null)
      setToast('Customer updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const openEditModal = (customer: CustomerResponse) => {
    setEditingCustomer(customer)
    setForm({
      name: customer.name,
      email: customer.email,
      phone: customer.phone,
      pan_number: customer.pan_number,
      aadhaar_number: customer.aadhaar_number,
      date_of_birth: customer.date_of_birth,
      annual_income: customer.annual_income,
      employment_type: customer.employment_type,
      address: customer.address,
      city: customer.city,
      state: customer.state,
      pincode: customer.pincode,
      status: customer.status
    })
    setShowEditModal(true)
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0
    }).format(amount)
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-IN')
  }

  const columns = [
    { key: 'customer_number' as const, header: 'Customer Number' },
    { key: 'name' as const, header: 'Name' },
    { key: 'email' as const, header: 'Email' },
    { key: 'phone' as const, header: 'Phone' },
    {
      key: 'annual_income' as const,
      header: 'Annual Income',
      render: (value: CustomerResponse[keyof CustomerResponse], row: CustomerResponse) => <span className="currency">{formatCurrency(value as number)}</span>
    },
    {
      key: 'cibil_score' as const,
      header: 'CIBIL Score',
      render: (value: CustomerResponse[keyof CustomerResponse]) => (value as number | null) || 'N/A'
    },
    {
      key: 'status' as const,
      header: 'Status',
      render: (value: CustomerResponse[keyof CustomerResponse]) => <span className={`badge badge-${value as string}`}>{value as string}</span>
    },
    {
      key: 'created_at' as const,
      header: 'Created At',
      render: (value: CustomerResponse[keyof CustomerResponse]) => formatDate(value as string)
    },
    {
      key: 'id' as const,
      header: 'Actions',
      render: (value: CustomerResponse[keyof CustomerResponse], row: CustomerResponse) => (
        <div className="actions">
          <button className="button button-sm" onClick={() => openEditModal(row)}>
            Edit
          </button>
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h2 className="page-title">Customers</h2>
        <button className="button" onClick={() => setShowCreateModal(true)}>
          + Add Customer
        </button>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input
            type="text"
            className="input"
            placeholder="Search by name, email, or phone"
            onChange={(e) => handleFilterChange('search', e.target.value)}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="select"
            onChange={(e) => handleFilterChange('status', e.target.value)}
          >
            <option value="">All Statuses</option>
            {CUSTOMER_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Employment Type</label>
          <select
            className="select"
            onChange={(e) => handleFilterChange('employment_type' as keyof CustomerListParams, e.target.value)}
          >
            <option value="">All Types</option>
            {EMPLOYMENT_TYPE_OPTIONS.map(type => (
              <option key={type} value={type}>{type.replace('_', ' ')}</option>
            ))}
          </select>
        </div>
      </div>

      {error && <div className="error">{error}</div>}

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
              <h3 className="modal-title">Add New Customer</h3>
              <button className="close-button" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="form-group">
                <label className="label">Name <span className="required">*</span></label>
                <input
                  type="text"
                  className="input"
                  required
                  value={form.name}
                  onChange={(e) => setForm(prev => ({ ...prev, name: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="label">Email <span className="required">*</span></label>
                <input
                  type="email"
                  className="input"
                  required
                  value={form.email}
                  onChange={(e) => setForm(prev => ({ ...prev, email: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="label">Phone <span className="required">*</span></label>
                <input
                  type="text"
                  className="input"
                  required
                  value={form.phone}
                  onChange={(e) => setForm(prev => ({ ...prev, phone: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="label">PAN Number <span className="required">*</span></label>
                <input
                  type="text"
                  className="input"
                  required
                  value={form.pan_number}
                  onChange={(e) => setForm(prev => ({ ...prev, pan_number: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="label">Aadhaar Number <span className="required">*</span></label>
                <input
                  type="text"
                  className="input"
                  required
                  value={form.aadhaar_number}
                  onChange={(e) => setForm(prev => ({ ...prev, aadhaar_number: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="label">Date of Birth <span className="required">*</span></label>
                <input
                  type="date"
                  className="input"
                  required
                  value={form.date_of_birth}
                  onChange={(e) => setForm(prev => ({ ...prev, date_of_birth: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="label">Annual Income <span className="required">*</span></label>
                <input
                  type="number"
                  className="input"
                  required
                  min="0"
                  value={form.annual_income}
                  onChange={(e) => setForm(prev => ({ ...prev, annual_income: Number(e.target.value) }))}
                />
              </div>
              <div className="form-group">
                <label className="label">Employment Type <span className="required">*</span></label>
                <select
                  className="select"
                  required
                  value={form.employment_type}
                  onChange={(e) => setForm(prev => ({ ...prev, employment_type: e.target.value as typeof form.employment_type }))}
                >
                  {EMPLOYMENT_TYPE_OPTIONS.map(type => (
                    <option key={type} value={type}>{type.replace('_', ' ')}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="label">Address</label>
                <input
                  type="text"
                  className="input"
                  value={form.address || ''}
                  onChange={(e) => setForm(prev => ({ ...prev, address: e.target.value }))}
                />
              </div>
              <div className="form-actions">
                <button type="button" className="button button-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="button">
                  Create Customer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Edit Customer</h3>
              <button className="close-button" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleEdit}>
              <div className="form-group">
                <label className="label">Name <span className="required">*</span></label>
                <input
                  type="text"
                  className="input"
                  required
                  value={form.name}
                  onChange={(e) => setForm(prev => ({ ...prev, name: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="label">Email <span className="required">*</span></label>
                <input
                  type="email"
                  className="input"
                  required
                  value={form.email}
                  onChange={(e) => setForm(prev => ({ ...prev, email: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="label">Annual Income <span className="required">*</span></label>
                <input
                  type="number"
                  className="input"
                  required
                  min="0"
                  value={form.annual_income}
                  onChange={(e) => setForm(prev => ({ ...prev, annual_income: Number(e.target.value) }))}
                />
              </div>
              <div className="form-group">
                <label className="label">Status</label>
                <select
                  className="select"
                  value={form.status || 'active'}
                  onChange={(e) => setForm(prev => ({ ...prev, status: e.target.value as typeof form.status }))}
                >
                  {CUSTOMER_STATUS_OPTIONS.map(status => (
                    <option key={status} value={status}>{status}</option>
                  ))}
                </select>
              </div>
              <div className="form-actions">
                <button type="button" className="button button-secondary" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="button">
                  Update Customer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  )
}