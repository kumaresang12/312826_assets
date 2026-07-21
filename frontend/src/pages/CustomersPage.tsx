import { useState, useEffect } from 'react'
import DataTable from '../components/DataTable'
import type { Column } from '../components/DataTable'
import { 
  get_customers, 
  create_customer, 
  update_customer, 
  delete_customer, 
  resend_verification 
} from '../api-client'
import type { 
  CustomerResponse, 
  CustomerCreateRequest, 
  CustomerUpdateRequest, 
  CustomerListParams 
} from '../types'
import { 
  ACCOUNT_STATUS_OPTIONS, 
  REGISTRATION_SOURCE_OPTIONS 
} from '../types'

export default function CustomersPage() {
  const [customers, setCustomers] = useState<CustomerResponse[]>([])
  const [loading, setLoading] = useState(false)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editingCustomer, setEditingCustomer] = useState<CustomerResponse | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [resendingEmail, setResendingEmail] = useState<string | null>(null)
  const [filters, setFilters] = useState<CustomerListParams>({
    page: 1,
    page_size: 25,
    sort_by: 'created_at',
    order: 'desc'
  })

  const [createForm, setCreateForm] = useState<CustomerCreateRequest>({
    email: '',
    password: '',
    first_name: '',
    last_name: '',
    phone: null,
    gdpr_consent: false,
    gdpr_consent_version: 'v1.0',
    marketing_consent: false,
    ccpa_opt_out: false,
    registration_source: 'web'
  })

  const [editForm, setEditForm] = useState<CustomerUpdateRequest | null>(null)

  const loadCustomers = async (params: CustomerListParams) => {
    setLoading(true)
    try {
      const response = await get_customers(params)
      setCustomers(response.data)
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadCustomers(filters)
  }, [filters])

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const customer = await create_customer(createForm)
      setCustomers(prev => [customer, ...prev])
      setShowCreateModal(false)
      setCreateForm({
        email: '',
        password: '',
        first_name: '',
        last_name: '',
        phone: null,
        gdpr_consent: false,
        gdpr_consent_version: 'v1.0',
        marketing_consent: false,
        ccpa_opt_out: false,
        registration_source: 'web'
      })
      setToast('Customer created successfully')
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingCustomer || !editForm) return

    try {
      const updated = await update_customer(editingCustomer.id, editForm)
      setCustomers(prev => prev.map(c => c.id === updated.id ? updated : c))
      setShowEditModal(false)
      setEditingCustomer(null)
      setEditForm(null)
      setToast('Customer updated successfully')
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const handleDelete = async (customer: CustomerResponse) => {
    if (!window.confirm(`Delete customer ${customer.email}?`)) return

    try {
      await delete_customer(customer.id)
      setCustomers(prev => prev.filter(c => c.id !== customer.id))
      setToast('Customer deleted successfully')
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const handleEdit = (customer: CustomerResponse) => {
    setEditingCustomer(customer)
    setEditForm({
      first_name: customer.first_name,
      last_name: customer.last_name,
      phone: customer.phone,
      account_status: customer.account_status,
      marketing_consent: customer.marketing_consent,
      ccpa_opt_out: customer.ccpa_opt_out
    })
    setShowEditModal(true)
  }

  const handleResendVerification = async (email: string) => {
    setResendingEmail(email)
    try {
      await resend_verification({ email })
      setToast('Verification email sent successfully')
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setResendingEmail(null)
    }
  }

  const getAvatarColor = (id: string) => {
    const hash = id.split('').reduce((a, b) => {
      a = ((a << 5) - a) + b.charCodeAt(0)
      return a & a
    }, 0)
    const colors = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4']
    return colors[Math.abs(hash) % colors.length]
  }

  const getRiskScoreClass = (score: number) => {
    if (score <= 30) return 'risk-low'
    if (score <= 60) return 'risk-medium'
    if (score <= 80) return 'risk-high'
    return 'risk-critical'
  }

  const columns: Column<CustomerResponse>[] = [
    {
      key: 'email',
      header: 'Customer',
      render: (_, row) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div 
            className="avatar" 
            style={{ backgroundColor: getAvatarColor(row.id) }}
          >
            {row.first_name.charAt(0).toUpperCase()}
          </div>
          <div>
            <div style={{ fontWeight: 500 }}>{row.email}</div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
              {row.first_name} {row.last_name}
            </div>
          </div>
        </div>
      )
    },
    {
      key: 'account_status',
      header: 'Status',
      render: (value) => (
        <span className={`status-pill status-${value}`}>
          {String(value)}
        </span>
      )
    },
    {
      key: 'email_verified',
      header: 'Email Verified',
      render: (value) => (
        <div className={`verification-badge ${value ? 'verification-verified' : 'verification-unverified'}`}>
          {value ? '✓ Verified' : '⚠ Unverified'}
        </div>
      )
    },
    {
      key: 'risk_score',
      header: 'Risk Score',
      render: (value) => (
        <span className={`risk-score ${getRiskScoreClass(Number(value))}`}>
          {String(value)}
        </span>
      )
    },
    {
      key: 'registration_source',
      header: 'Source',
      render: (value) => <span style={{ textTransform: 'capitalize' }}>{String(value)}</span>
    },
    {
      key: 'created_at',
      header: 'Registered',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button 
            className="btn btn-sm btn-secondary"
            onClick={() => handleEdit(row)}
          >
            Edit
          </button>
          {!row.email_verified && (
            <button 
              className="btn btn-sm"
              disabled={resendingEmail === row.email}
              onClick={() => handleResendVerification(row.email)}
            >
              {resendingEmail === row.email ? 'Sending...' : 'Resend'}
            </button>
          )}
          <button 
            className="btn btn-sm btn-danger"
            onClick={() => handleDelete(row)}
          >
            Delete
          </button>
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Customers</h1>
        <button className="btn" onClick={() => setShowCreateModal(true)}>
          + Register Customer
        </button>
      </div>

      <div className="filters">
        <div className="filters-grid">
          <div className="form-group">
            <label className="form-label">Search</label>
            <input
              type="text"
              className="form-input"
              placeholder="Search by email or name..."
              value={filters.search || ''}
              onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Account Status</label>
            <select
              className="form-select"
              value={filters.account_status || ''}
              onChange={(e) => setFilters(prev => ({ ...prev, account_status: e.target.value as any }))}
            >
              <option value="">All Status</option>
              {ACCOUNT_STATUS_OPTIONS.map(status => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Registration Source</label>
            <select
              className="form-select"
              value={filters.registration_source || ''}
              onChange={(e) => setFilters(prev => ({ ...prev, registration_source: e.target.value }))}
            >
              <option value="">All Sources</option>
              {REGISTRATION_SOURCE_OPTIONS.map(source => (
                <option key={source} value={source}>{source}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <div className="checkbox-group">
              <input
                type="checkbox"
                checked={filters.email_verified || false}
                onChange={(e) => setFilters(prev => ({ ...prev, email_verified: e.target.checked }))}
              />
              <label>Email Verified Only</label>
            </div>
          </div>
        </div>
      </div>

      <DataTable
        data={customers}
        columns={columns}
        loading={loading}
        emptyMessage="No customers found"
      />

      {showCreateModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Register New Customer</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="modal-body">
                <div className="form-grid">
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
                    <label className="form-label">Password *</label>
                    <input
                      type="password"
                      className="form-input"
                      required
                      minLength={12}
                      value={createForm.password}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, password: e.target.value }))}
                    />
                  </div>
                  <div className="form-grid form-grid-2">
                    <div className="form-group">
                      <label className="form-label">First Name *</label>
                      <input
                        type="text"
                        className="form-input"
                        required
                        value={createForm.first_name}
                        onChange={(e) => setCreateForm(prev => ({ ...prev, first_name: e.target.value }))}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Last Name *</label>
                      <input
                        type="text"
                        className="form-input"
                        required
                        value={createForm.last_name}
                        onChange={(e) => setCreateForm(prev => ({ ...prev, last_name: e.target.value }))}
                      />
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Phone</label>
                    <input
                      type="tel"
                      className="form-input"
                      value={createForm.phone || ''}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, phone: e.target.value || null }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Registration Source</label>
                    <select
                      className="form-select"
                      value={createForm.registration_source}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, registration_source: e.target.value }))}
                    >
                      {REGISTRATION_SOURCE_OPTIONS.map(source => (
                        <option key={source} value={source}>{source}</option>
                      ))}
                    </select>
                  </div>
                  <div className="checkbox-group">
                    <input
                      type="checkbox"
                      required
                      checked={createForm.gdpr_consent}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, gdpr_consent: e.target.checked }))}
                    />
                    <label>GDPR Consent Required *</label>
                  </div>
                  <div className="checkbox-group">
                    <input
                      type="checkbox"
                      checked={createForm.marketing_consent}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, marketing_consent: e.target.checked }))}
                    />
                    <label>Marketing Consent</label>
                  </div>
                  <div className="checkbox-group">
                    <input
                      type="checkbox"
                      checked={createForm.ccpa_opt_out}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, ccpa_opt_out: e.target.checked }))}
                    />
                    <label>CCPA Opt Out</label>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn">
                  Create Customer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && editingCustomer && editForm && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Edit Customer</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-grid form-grid-2">
                    <div className="form-group">
                      <label className="form-label">First Name</label>
                      <input
                        type="text"
                        className="form-input"
                        value={editForm.first_name || ''}
                        onChange={(e) => setEditForm(prev => prev ? ({ ...prev, first_name: e.target.value }) : null)}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Last Name</label>
                      <input
                        type="text"
                        className="form-input"
                        value={editForm.last_name || ''}
                        onChange={(e) => setEditForm(prev => prev ? ({ ...prev, last_name: e.target.value }) : null)}
                      />
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Phone</label>
                    <input
                      type="tel"
                      className="form-input"
                      value={editForm.phone || ''}
                      onChange={(e) => setEditForm(prev => prev ? ({ ...prev, phone: e.target.value || null }) : null)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Account Status</label>
                    <select
                      className="form-select"
                      value={editForm.account_status || ''}
                      onChange={(e) => setEditForm(prev => prev ? ({ ...prev, account_status: e.target.value as any }) : null)}
                    >
                      {ACCOUNT_STATUS_OPTIONS.map(status => (
                        <option key={status} value={status}>{status}</option>
                      ))}
                    </select>
                  </div>
                  <div className="checkbox-group">
                    <input
                      type="checkbox"
                      checked={editForm.marketing_consent || false}
                      onChange={(e) => setEditForm(prev => prev ? ({ ...prev, marketing_consent: e.target.checked }) : null)}
                    />
                    <label>Marketing Consent</label>
                  </div>
                  <div className="checkbox-group">
                    <input
                      type="checkbox"
                      checked={editForm.ccpa_opt_out || false}
                      onChange={(e) => setEditForm(prev => prev ? ({ ...prev, ccpa_opt_out: e.target.checked }) : null)}
                    />
                    <label>CCPA Opt Out</label>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn">
                  Update Customer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('success') ? 'toast-success' : 'toast-error'}`}>
          {toast}
          <button onClick={() => setToast(null)}>×</button>
        </div>
      )}
    </div>
  )
}