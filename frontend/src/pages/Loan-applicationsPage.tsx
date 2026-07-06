import { useState, useEffect } from 'react'
import DataTable from '../components/DataTable'
import { get_loan_applications, create_loan_application, approve_loan_application, reject_loan_application, get_customers } from '../api-client'
import type { LoanApplicationResponse, LoanApplicationRequest, LoanApplicationListParams, CustomerResponse } from '../types'
import { APPLICATION_STATUS_OPTIONS, RISK_TIER_OPTIONS, LOAN_PURPOSE_OPTIONS } from '../types'

export default function LoanApplicationsPage() {
  const [applications, setApplications] = useState<LoanApplicationResponse[]>([])
  const [customers, setCustomers] = useState<CustomerResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [filters, setFilters] = useState<LoanApplicationListParams>({})
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showApproveModal, setShowApproveModal] = useState(false)
  const [showRejectModal, setShowRejectModal] = useState(false)
  const [selectedApplication, setSelectedApplication] = useState<LoanApplicationResponse | null>(null)
  const [form, setForm] = useState<LoanApplicationRequest>({
    customer_id: '',
    requested_amount: 0,
    tenure_months: 12,
    purpose: 'personal_loan',
    monthly_income: 0,
    existing_emi: 0
  })
  const [approveForm, setApproveForm] = useState({
    approved_amount: 0,
    approved_rate: 0,
    tenure_months: 12,
    comments: ''
  })
  const [rejectForm, setRejectForm] = useState({ reason: '' })

  const loadApplications = async (params: LoanApplicationListParams = {}) => {
    try {
      setLoading(true)
      const data = await get_loan_applications(params)
      setApplications(data.items)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadCustomers = async () => {
    try {
      const data = await get_customers()
      setCustomers(data.items)
    } catch (err) {
      console.error('Failed to load customers:', err)
    }
  }

  useEffect(() => {
    loadApplications(filters)
  }, [filters])

  useEffect(() => {
    loadCustomers()
  }, [])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleFilterChange = (key: keyof LoanApplicationListParams, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value || undefined }))
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newApplication = await create_loan_application(form)
      setApplications(prev => [newApplication, ...prev])
      setShowCreateModal(false)
      setForm({
        customer_id: '',
        requested_amount: 0,
        tenure_months: 12,
        purpose: 'personal_loan',
        monthly_income: 0,
        existing_emi: 0
      })
      setToast('Loan application created successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleApprove = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedApplication) return
    try {
      const updatedApplication = await approve_loan_application(selectedApplication.id, approveForm)
      setApplications(prev => prev.map(app => app.id === updatedApplication.id ? updatedApplication : app))
      setShowApproveModal(false)
      setSelectedApplication(null)
      setToast('Loan application approved successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleReject = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedApplication) return
    try {
      const updatedApplication = await reject_loan_application(selectedApplication.id, rejectForm)
      setApplications(prev => prev.map(app => app.id === updatedApplication.id ? updatedApplication : app))
      setShowRejectModal(false)
      setSelectedApplication(null)
      setRejectForm({ reason: '' })
      setToast('Loan application rejected')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const openApproveModal = (application: LoanApplicationResponse) => {
    setSelectedApplication(application)
    setApproveForm({
      approved_amount: application.requested_amount,
      approved_rate: 12,
      tenure_months: application.tenure_months,
      comments: ''
    })
    setShowApproveModal(true)
  }

  const openRejectModal = (application: LoanApplicationResponse) => {
    setSelectedApplication(application)
    setShowRejectModal(true)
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

  const getCustomerName = (customerId: string) => {
    const customer = customers.find(c => c.id === customerId)
    return customer ? customer.name : 'Unknown'
  }

  const columns = [
    { key: 'application_number' as const, header: 'Application Number' },
    {
      key: 'customer_id' as const,
      header: 'Customer Name',
      render: (value: LoanApplicationResponse[keyof LoanApplicationResponse]) => getCustomerName(value as string)
    },
    {
      key: 'requested_amount' as const,
      header: 'Requested Amount',
      render: (value: LoanApplicationResponse[keyof LoanApplicationResponse]) => <span className="currency">{formatCurrency(value as number)}</span>
    },
    {
      key: 'purpose' as const,
      header: 'Purpose',
      render: (value: LoanApplicationResponse[keyof LoanApplicationResponse]) => (value as string).replace('_', ' ')
    },
    {
      key: 'status' as const,
      header: 'Status',
      render: (value: LoanApplicationResponse[keyof LoanApplicationResponse]) => <span className={`badge badge-${value as string}`}>{value as string}</span>
    },
    {
      key: 'risk_tier' as const,
      header: 'Risk Tier',
      render: (value: LoanApplicationResponse[keyof LoanApplicationResponse]) => <span className={`badge badge-${value as string}`}>{value as string}</span>
    },
    {
      key: 'created_at' as const,
      header: 'Created At',
      render: (value: LoanApplicationResponse[keyof LoanApplicationResponse]) => formatDate(value as string)
    },
    {
      key: 'id' as const,
      header: 'Actions',
      render: (value: LoanApplicationResponse[keyof LoanApplicationResponse], row: LoanApplicationResponse) => (
        <div className="actions">
          {row.status === 'pending' && (
            <>
              <button className="button button-sm button-success" onClick={() => openApproveModal(row)}>
                Approve
              </button>
              <button className="button button-sm button-error" onClick={() => openRejectModal(row)}>
                Reject
              </button>
            </>
          )}
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h2 className="page-title">Loan Applications</h2>
        <button className="button" onClick={() => setShowCreateModal(true)}>
          + New Application
        </button>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="select"
            onChange={(e) => handleFilterChange('status', e.target.value)}
          >
            <option value="">All Statuses</option>
            {APPLICATION_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Risk Tier</label>
          <select
            className="select"
            onChange={(e) => handleFilterChange('risk_tier', e.target.value)}
          >
            <option value="">All Risk Tiers</option>
            {RISK_TIER_OPTIONS.map(tier => (
              <option key={tier} value={tier}>{tier}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Purpose</label>
          <select
            className="select"
            onChange={(e) => handleFilterChange('purpose' as keyof LoanApplicationListParams, e.target.value)}
          >
            <option value="">All Purposes</option>
            {LOAN_PURPOSE_OPTIONS.map(purpose => (
              <option key={purpose} value={purpose}>{purpose.replace('_', ' ')}</option>
            ))}
          </select>
        </div>
      </div>

      {error && <div className="error">{error}</div>}

      <DataTable 
        data={applications} 
        columns={columns} 
        loading={loading}
        emptyMessage="No loan applications found"
      />

      {showCreateModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">New Loan Application</h3>
              <button className="close-button" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="form-group">
                <label className="label">Customer <span className="required">*</span></label>
                <select
                  className="select"
                  required
                  value={form.customer_id}
                  onChange={(e) => setForm(prev => ({ ...prev, customer_id: e.target.value }))}
                >
                  <option value="">Select Customer</option>
                  {customers.map(customer => (
                    <option key={customer.id} value={customer.id}>{customer.name}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="label">Requested Amount <span className="required">*</span></label>
                <input
                  type="number"
                  className="input"
                  required
                  min="10000"
                  value={form.requested_amount}
                  onChange={(e) => setForm(prev => ({ ...prev, requested_amount: Number(e.target.value) }))}
                />
              </div>
              <div className="form-group">
                <label className="label">Tenure (Months) <span className="required">*</span></label>
                <input
                  type="number"
                  className="input"
                  required
                  min="12"
                  max="360"
                  value={form.tenure_months}
                  onChange={(e) => setForm(prev => ({ ...prev, tenure_months: Number(e.target.value) }))}
                />
              </div>
              <div className="form-group">
                <label className="label">Purpose <span className="required">*</span></label>
                <select
                  className="select"
                  required
                  value={form.purpose}
                  onChange={(e) => setForm(prev => ({ ...prev, purpose: e.target.value as typeof form.purpose }))}
                >
                  {LOAN_PURPOSE_OPTIONS.map(purpose => (
                    <option key={purpose} value={purpose}>{purpose.replace('_', ' ')}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="label">Monthly Income <span className="required">*</span></label>
                <input
                  type="number"
                  className="input"
                  required
                  min="0"
                  value={form.monthly_income}
                  onChange={(e) => setForm(prev => ({ ...prev, monthly_income: Number(e.target.value) }))}
                />
              </div>
              <div className="form-group">
                <label className="label">Existing EMI</label>
                <input
                  type="number"
                  className="input"
                  min="0"
                  value={form.existing_emi}
                  onChange={(e) => setForm(prev => ({ ...prev, existing_emi: Number(e.target.value) }))}
                />
              </div>
              <div className="form-actions">
                <button type="button" className="button button-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="button">
                  Submit Application
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showApproveModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Approve Loan Application</h3>
              <button className="close-button" onClick={() => setShowApproveModal(false)}>×</button>
            </div>
            <form onSubmit={handleApprove}>
              <div className="form-group">
                <label className="label">Approved Amount <span className="required">*</span></label>
                <input
                  type="number"
                  className="input"
                  required
                  min="0"
                  value={approveForm.approved_amount}
                  onChange={(e) => setApproveForm(prev => ({ ...prev, approved_amount: Number(e.target.value) }))}
                />
              </div>
              <div className="form-group">
                <label className="label">Approved Rate (%) <span className="required">*</span></label>
                <input
                  type="number"
                  className="input"
                  required
                  min="0"
                  step="0.1"
                  value={approveForm.approved_rate}
                  onChange={(e) => setApproveForm(prev => ({ ...prev, approved_rate: Number(e.target.value) }))}
                />
              </div>
              <div className="form-group">
                <label className="label">Tenure (Months) <span className="required">*</span></label>
                <input
                  type="number"
                  className="input"
                  required
                  min="12"
                  max="360"
                  value={approveForm.tenure_months}
                  onChange={(e) => setApproveForm(prev => ({ ...prev, tenure_months: Number(e.target.value) }))}
                />
              </div>
              <div className="form-group">
                <label className="label">Comments</label>
                <input
                  type="text"
                  className="input"
                  value={approveForm.comments}
                  onChange={(e) => setApproveForm(prev => ({ ...prev, comments: e.target.value }))}
                />
              </div>
              <div className="form-actions">
                <button type="button" className="button button-secondary" onClick={() => setShowApproveModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="button button-success">
                  Approve Application
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showRejectModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Reject Loan Application</h3>
              <button className="close-button" onClick={() => setShowRejectModal(false)}>×</button>
            </div>
            <form onSubmit={handleReject}>
              <div className="form-group">
                <label className="label">Rejection Reason <span className="required">*</span></label>
                <input
                  type="text"
                  className="input"
                  required
                  value={rejectForm.reason}
                  onChange={(e) => setRejectForm(prev => ({ ...prev, reason: e.target.value }))}
                />
              </div>
              <div className="form-actions">
                <button type="button" className="button button-secondary" onClick={() => setShowRejectModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="button button-error">
                  Reject Application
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