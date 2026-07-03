import { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { get_customers, create_customer, update_customer } from '../api-client'
import type { CustomerResponse, CreateCustomerRequest, UpdateCustomerRequest, CustomerListParams, CustomerStatus } from '../types'
import { CUSTOMER_STATUS_OPTIONS } from '../types'

export default function CustomersPage() {
  const [customers, setCustomers] = useState<CustomerResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showModal, setShowModal] = useState(false)
  const [editingCustomer, setEditingCustomer] = useState<CustomerResponse | null>(null)
  const [filters, setFilters] = useState<CustomerListParams>({})
  const [form, setForm] = useState<CreateCustomerRequest>({
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    date_of_birth: '',
    address: ''
  })
  const [toast, setToast] = useState<string | null>(null)

  const loadData = async (params: CustomerListParams = {}) => {
    try {
      setLoading(true)
      const response = await get_customers(params)
      setCustomers(response.items)
      setError(null)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData(filters)
  }, [filters])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      if (editingCustomer) {
        const updated = await update_customer(editingCustomer.id, form as UpdateCustomerRequest)
        setCustomers(customers.map(c => c.id === updated.id ? updated : c))
        setToast('Customer updated successfully')
      } else {
        const created = await create_customer(form)
        setCustomers([...customers, created])
        setToast('Customer created successfully')
      }
      setShowModal(false)
      setEditingCustomer(null)
      setForm({
        first_name: '',
        last_name: '',
        email: '',
        phone: '',
        date_of_birth: '',
        address: ''
      })
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const openCreateModal = () => {
    setEditingCustomer(null)
    setForm({
      first_name: '',
      last_name: '',
      email: '',
      phone: '',
      date_of_birth: '',
      address: ''
    })
    setShowModal(true)
  }

  const openEditModal = (customer: CustomerResponse) => {
    setEditingCustomer(customer)
    setForm({
      first_name: customer.first_name,
      last_name: customer.last_name,
      email: customer.email || '',
      phone: customer.phone,
      date_of_birth: customer.date_of_birth || '',
      address: customer.address,
      pan_number: customer.pan_number,
      annual_income: customer.annual_income
    })
    setShowModal(true)
  }

  const formatCurrency = (amount: number | null) => {
    if (!amount) return '—'
    return `₹${amount.toLocaleString('en-IN')}`
  }

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('en-IN')
  }

  const columns: Column<CustomerResponse>[] = [
    { 
      key: 'customer_number', 
      header: 'Customer #',
      render: (value) => <span className="customer-number">{value}</span>
    },
    { key: 'first_name', header: 'First Name' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'email', header: 'Email' },
    { key: 'phone', header: 'Phone' },
    {
      key: 'status',
      header: 'Status',
      render: (value) => <span className={`status-pill status-${value}`}>{String(value)}</span>
    },
    {
      key: 'credit_score',
      header: 'Credit Score',
      render: (value) => value ? String(value) : '—'
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => formatDate(String(value))
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <button className="btn btn-secondary btn-sm" onClick={() => openEditModal(row)}>
          Edit
        </button>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Customers</h1>
        <p className="page-subtitle">Manage customer information and profiles</p>
      </div>

      <div className="card">
        <div className="filters">
          <input
            type="text"
            placeholder="Search by name or email..."
            className="input"
            value={filters.search || ''}
            onChange={(e) => setFilters({ ...filters, search: e.target.value })}
          />
          <select
            className="select"
            value={filters.status || ''}
            onChange={(e) => setFilters({ ...filters, status: (e.target.value || undefined) as CustomerStatus | undefined })}
          >
            <option value="">All Status</option>
            {CUSTOMER_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
          <button className="btn btn-primary" onClick={openCreateModal}>
            + Add Customer
          </button>
        </div>

        {loading ? (
          <div className="loading">Loading customers...</div>
        ) : error ? (
          <div className="empty-state">
            <p>Error: {error}</p>
          </div>
        ) : (
          <DataTable data={customers} columns={columns} />
        )}
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">
                {editingCustomer ? 'Edit Customer' : 'Create Customer'}
              </h2>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label">First Name *</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.first_name}
                  onChange={(e) => setForm({ ...form, first_name: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Last Name *</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.last_name}
                  onChange={(e) => setForm({ ...form, last_name: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Email *</label>
                <input
                  type="email"
                  className="form-input"
                  value={form.email || ''}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  required
                  disabled={!!editingCustomer}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Phone *</label>
                <input
                  type="tel"
                  className="form-input"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Date of Birth *</label>
                <input
                  type="date"
                  className="form-input"
                  value={form.date_of_birth || ''}
                  onChange={(e) => setForm({ ...form, date_of_birth: e.target.value })}
                  required
                  disabled={!!editingCustomer}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Address *</label>
                <textarea
                  className="form-textarea"
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">PAN Number</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.pan_number || ''}
                  onChange={(e) => setForm({ ...form, pan_number: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Annual Income</label>
                <input
                  type="number"
                  className="form-input"
                  value={form.annual_income || ''}
                  onChange={(e) => setForm({ ...form, annual_income: e.target.value ? Number(e.target.value) : undefined })}
                />
              </div>
              {editingCustomer && (
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-select"
                    value={(form as any).status || editingCustomer.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value as CustomerStatus } as any)}
                  >
                    {CUSTOMER_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
              )}
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingCustomer ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast" onClick={() => setToast(null)}>
          <p>{toast}</p>
        </div>
      )}
    </div>
  )
}