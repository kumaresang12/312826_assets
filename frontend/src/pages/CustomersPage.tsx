import { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { get_customers, create_customer, update_customer, verify_customer_otp, resend_customer_otp } from '../api-client'
import type { CustomerResponse, CustomerListParams, CustomerCreateRequest, CustomerUpdateRequest, OTPVerifyRequest, OTPResendRequest, CustomerStatus } from '../types'
import { CUSTOMER_STATUS_OPTIONS, OTP_CHANNEL_OPTIONS } from '../types'

export default function CustomersPage() {
  const [customers, setCustomers] = useState<CustomerResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [filters, setFilters] = useState<CustomerListParams>({})
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [showOtpModal, setShowOtpModal] = useState(false)
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerResponse | null>(null)
  const [createForm, setCreateForm] = useState<CustomerCreateRequest>({
    name: '',
    mobile_number: '',
    email: '',
    address: '',
    date_of_birth: ''
  })
  const [editForm, setEditForm] = useState<CustomerUpdateRequest | null>(null)
  const [otpForm, setOtpForm] = useState<OTPVerifyRequest>({
    otp: '',
    channel: 'sms'
  })
  const [submitting, setSubmitting] = useState(false)
  const [resendingOtp, setResendingOtp] = useState<string | null>(null)

  useEffect(() => {
    loadCustomers()
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const loadCustomers = async () => {
    try {
      setLoading(true)
      setError(null)
      const response = await get_customers(filters)
      setCustomers(response.customers)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      const customer = await create_customer(createForm)
      setCustomers([...customers, customer])
      setShowCreateModal(false)
      setCreateForm({
        name: '',
        mobile_number: '',
        email: '',
        address: '',
        date_of_birth: ''
      })
      setToast('Customer registered successfully')
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedCustomer || !editForm) return
    setSubmitting(true)
    try {
      const updated = await update_customer(selectedCustomer.id, editForm)
      setCustomers(customers.map(c => c.id === updated.id ? updated : c))
      setShowEditModal(false)
      setSelectedCustomer(null)
      setEditForm(null)
      setToast('Customer updated successfully')
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedCustomer) return
    setSubmitting(true)
    try {
      const updated = await verify_customer_otp(selectedCustomer.id, otpForm)
      setCustomers(customers.map(c => c.id === updated.id ? updated : c))
      setShowOtpModal(false)
      setSelectedCustomer(null)
      setOtpForm({ otp: '', channel: 'sms' })
      setToast('OTP verified successfully')
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleResendOtp = async (customer: CustomerResponse, channel: 'sms' | 'email') => {
    setResendingOtp(customer.id)
    try {
      const request: OTPResendRequest = { channel }
      await resend_customer_otp(customer.id, request)
      setToast(`OTP resent via ${channel}`)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setResendingOtp(null)
    }
  }

  const openEditModal = (customer: CustomerResponse) => {
    setSelectedCustomer(customer)
    setEditForm({
      name: customer.name,
      address: customer.address
    })
    setShowEditModal(true)
  }

  const openOtpModal = (customer: CustomerResponse) => {
    setSelectedCustomer(customer)
    setShowOtpModal(true)
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString()
  }

  const columns: Column<CustomerResponse>[] = [
    { key: 'customer_id', header: 'Customer ID' },
    { key: 'name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'mobile_number', header: 'Mobile' },
    { 
      key: 'status', 
      header: 'Status',
      render: (value) => (
        <span className={`status-badge status-${value}`}>
          {String(value)}
        </span>
      )
    },
    { 
      key: 'mobile_verified', 
      header: 'Mobile Verified',
      render: (value) => value ? '✓' : '✗'
    },
    { 
      key: 'email_verified', 
      header: 'Email Verified',
      render: (value) => value ? '✓' : '✗'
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
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button 
            className="btn btn-sm btn-secondary"
            onClick={() => openEditModal(row)}
          >
            Edit
          </button>
          {row.status === 'pending' && (
            <>
              <button 
                className="btn btn-sm btn-primary"
                onClick={() => openOtpModal(row)}
              >
                Verify OTP
              </button>
              <button 
                className="btn btn-sm btn-secondary"
                onClick={() => handleResendOtp(row, 'sms')}
                disabled={resendingOtp === row.id}
              >
                {resendingOtp === row.id ? 'Sending...' : 'Resend SMS'}
              </button>
            </>
          )}
        </div>
      )
    }
  ]

  if (loading) {
    return <div className="loading">Loading customers...</div>
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Customers</h1>
        <button 
          className="btn btn-primary"
          onClick={() => setShowCreateModal(true)}
        >
          + Register Customer
        </button>
      </div>

      {error && (
        <div className="error-message">
          {error}
          <button onClick={() => setError(null)} style={{ float: 'right' }}>×</button>
        </div>
      )}

      <div className="filters">
        <div className="filter-grid">
          <div className="form-group">
            <label className="form-label">Status</label>
            <select 
              className="form-select"
              value={filters.status || ''}
              onChange={(e) => setFilters({ ...filters, status: e.target.value as CustomerStatus || undefined })}
            >
              <option value="">All</option>
              {CUSTOMER_STATUS_OPTIONS.map(status => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Search</label>
            <input
              type="text"
              className="form-input"
              placeholder="Search customers..."
              value={filters.search || ''}
              onChange={(e) => setFilters({ ...filters, search: e.target.value || undefined })}
            />
          </div>
          <div className="form-group">
            <label className="form-label">&nbsp;</label>
            <button 
              className="btn btn-secondary"
              onClick={loadCustomers}
            >
              Refresh
            </button>
          </div>
        </div>
      </div>

      <DataTable data={customers} columns={columns} />

      {showCreateModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Register New Customer</h2>
            </div>
            <form onSubmit={handleCreateSubmit}>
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
                <label className="form-label">Mobile Number *</label>
                <input
                  type="tel"
                  className="form-input"
                  required
                  value={createForm.mobile_number}
                  onChange={(e) => setCreateForm({ ...createForm, mobile_number: e.target.value })}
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
                <label className="form-label">Address *</label>
                <textarea
                  className="form-input"
                  required
                  value={createForm.address}
                  onChange={(e) => setCreateForm({ ...createForm, address: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Date of Birth *</label>
                <input
                  type="date"
                  className="form-input"
                  required
                  value={createForm.date_of_birth}
                  onChange={(e) => setCreateForm({ ...createForm, date_of_birth: e.target.value })}
                />
              </div>
              <div className="modal-actions">
                <button 
                  type="button" 
                  className="btn btn-secondary"
                  onClick={() => setShowCreateModal(false)}
                  disabled={submitting}
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="btn btn-primary"
                  disabled={submitting}
                >
                  {submitting ? 'Creating...' : 'Register Customer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && selectedCustomer && editForm && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Edit Customer</h2>
            </div>
            <form onSubmit={handleEditSubmit}>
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
                <label className="form-label">Address</label>
                <textarea
                  className="form-input"
                  value={editForm.address || ''}
                  onChange={(e) => setEditForm({ ...editForm, address: e.target.value })}
                />
              </div>
              <div className="modal-actions">
                <button 
                  type="button" 
                  className="btn btn-secondary"
                  onClick={() => {
                    setShowEditModal(false)
                    setSelectedCustomer(null)
                    setEditForm(null)
                  }}
                  disabled={submitting}
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="btn btn-primary"
                  disabled={submitting}
                >
                  {submitting ? 'Updating...' : 'Update Customer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showOtpModal && selectedCustomer && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Verify OTP</h2>
            </div>
            <form onSubmit={handleVerifyOtp}>
              <div className="form-group">
                <label className="form-label">OTP Code *</label>
                <input
                  type="text"
                  className="form-input"
                  required
                  maxLength={6}
                  placeholder="Enter 6-digit OTP"
                  value={otpForm.otp}
                  onChange={(e) => setOtpForm({ ...otpForm, otp: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Channel *</label>
                <div className="radio-group">
                  {OTP_CHANNEL_OPTIONS.map(channel => (
                    <div key={channel} className="radio-item">
                      <input
                        type="radio"
                        id={channel}
                        name="channel"
                        value={channel}
                        checked={otpForm.channel === channel}
                        onChange={(e) => setOtpForm({ ...otpForm, channel: e.target.value as 'sms' | 'email' })}
                      />
                      <label htmlFor={channel}>{channel.toUpperCase()}</label>
                    </div>
                  ))}
                </div>
              </div>
              <div className="modal-actions">
                <button 
                  type="button" 
                  className="btn btn-secondary"
                  onClick={() => {
                    setShowOtpModal(false)
                    setSelectedCustomer(null)
                    setOtpForm({ otp: '', channel: 'sms' })
                  }}
                  disabled={submitting}
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="btn btn-primary"
                  disabled={submitting}
                >
                  {submitting ? 'Verifying...' : 'Verify OTP'}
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
  )
}