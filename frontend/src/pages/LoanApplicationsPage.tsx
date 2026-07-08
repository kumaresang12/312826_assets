import { useState, useEffect } from 'react'
import type { 
  LoanApplicationResponse, 
  CreateLoanApplicationInput, 
  UpdateLoanApplicationInput,
  LoanApplicationListParams,
  LoanStatus,
  TermMonths,
  EmploymentStatus,
  PaymentCalculationResponse
} from '../types'
import { 
  LOAN_STATUS_OPTIONS, 
  TERM_MONTHS_OPTIONS, 
  EMPLOYMENT_STATUS_OPTIONS 
} from '../types'
import { 
  get_loan_applications, 
  create_loan_application, 
  update_loan_application,
  submit_loan_application,
  calculate_monthly_payment
} from '../api-client'
import DataTable, { Column } from '../components/DataTable'

export default function LoanApplicationsPage() {
  const [applications, setApplications] = useState<LoanApplicationResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [editingApplication, setEditingApplication] = useState<LoanApplicationResponse | null>(null)
  const [filters, setFilters] = useState<LoanApplicationListParams>({ 
    customer_id: 'sample-customer-id', // In real app, this would come from auth
    page: 1,
    page_size: 20
  })
  const [formData, setFormData] = useState<CreateLoanApplicationInput>({
    customer_id: 'sample-customer-id',
    amount: 10000,
    term_months: 36
  })
  const [payment, setPayment] = useState<PaymentCalculationResponse | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [calculating, setCalculating] = useState(false)

  useEffect(() => {
    loadApplications()
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 5000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const loadApplications = async () => {
    try {
      setLoading(true)
      const response = await get_loan_applications(filters)
      setApplications(response.items)
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      setSubmitting(true)
      const application = await create_loan_application(formData)
      setApplications(prev => [...prev, application])
      setShowCreateModal(false)
      resetForm()
      setToast('Application created successfully')
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingApplication) return
    
    try {
      setSubmitting(true)
      const updateData: UpdateLoanApplicationInput = {
        amount: formData.amount,
        term_months: formData.term_months,
        purpose: formData.purpose,
        personal_info: formData.personal_info,
        financial_info: formData.financial_info
      }
      const updated = await update_loan_application(editingApplication.id, updateData)
      setApplications(prev => prev.map(a => a.id === updated.id ? updated : a))
      setEditingApplication(null)
      setToast('Application updated successfully')
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleSubmit = async (application: LoanApplicationResponse) => {
    try {
      const updated = await submit_loan_application(application.id, { terms_accepted: true })
      setApplications(prev => prev.map(a => a.id === updated.id ? updated : a))
      setToast('Application submitted successfully')
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const handleCalculatePayment = async (applicationId: string) => {
    try {
      setCalculating(true)
      const calculation = await calculate_monthly_payment(applicationId)
      setPayment(calculation)
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setCalculating(false)
    }
  }

  const resetForm = () => {
    setFormData({
      customer_id: 'sample-customer-id',
      amount: 10000,
      term_months: 36
    })
    setPayment(null)
  }

  const startEdit = (application: LoanApplicationResponse) => {
    setEditingApplication(application)
    setFormData({
      customer_id: application.customer_id,
      amount: application.amount,
      term_months: application.term_months as TermMonths,
      purpose: application.purpose,
      personal_info: application.personal_info,
      financial_info: application.financial_info
    })
  }

  const columns: Column<LoanApplicationResponse>[] = [
    { key: 'reference_number', header: 'Reference' },
    { 
      key: 'amount', 
      header: 'Amount',
      render: (value) => `$${Number(value).toLocaleString()}`
    },
    { key: 'term_months', header: 'Term (months)' },
    {
      key: 'status',
      header: 'Status',
      render: (value) => (
        <span className={`badge badge-${value}`}>
          {String(value).replace('_', ' ')}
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
      render: (_, application) => (
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button
            onClick={() => startEdit(application)}
            className="btn btn-sm btn-secondary"
            disabled={application.status === 'submitted' || application.status === 'approved'}
          >
            Edit
          </button>
          {application.status === 'draft' && (
            <button
              onClick={() => handleSubmit(application)}
              className="btn btn-sm btn-success"
            >
              Submit
            </button>
          )}
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Loan Applications</h1>
        <p className="page-subtitle">Manage loan applications</p>
      </div>

      <div className="filters">
        <div className="form-group">
          <label className="form-label">Status</label>
          <select
            className="form-select"
            value={filters.status || ''}
            onChange={(e) => setFilters(prev => ({ 
              ...prev, 
              status: e.target.value as LoanStatus || undefined 
            }))}
          >
            <option value="">All Statuses</option>
            {LOAN_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>
                {status.replace('_', ' ')}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Applications</h2>
          <button 
            onClick={() => setShowCreateModal(true)}
            className="btn"
          >
            New Application
          </button>
        </div>
        <div className="card-content">
          <DataTable
            data={applications}
            columns={columns}
            loading={loading}
            emptyMessage="No applications found."
          />
        </div>
      </div>

      {showCreateModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">New Loan Application</h3>
            </div>
            <form onSubmit={handleCreate}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Amount *</label>
                  <input
                    type="number"
                    className="form-input"
                    value={formData.amount}
                    onChange={(e) => setFormData(prev => ({ ...prev, amount: Number(e.target.value) }))}
                    min={1000}
                    max={100000}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Term (months) *</label>
                  <select
                    className="form-select"
                    value={formData.term_months}
                    onChange={(e) => setFormData(prev => ({ ...prev, term_months: Number(e.target.value) as TermMonths }))}
                    required
                  >
                    {TERM_MONTHS_OPTIONS.map(months => (
                      <option key={months} value={months}>{months} months</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Purpose</label>
                  <textarea
                    className="form-textarea"
                    value={formData.purpose || ''}
                    onChange={(e) => setFormData(prev => ({ ...prev, purpose: e.target.value }))}
                    placeholder="What will you use this loan for?"
                  />
                </div>
                
                <h4>Personal Information</h4>
                <div className="form-group">
                  <label className="form-label">Social Security Number</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.personal_info?.ssn || ''}
                    onChange={(e) => setFormData(prev => ({ 
                      ...prev, 
                      personal_info: { ...prev.personal_info, ssn: e.target.value }
                    }))}
                    placeholder="XXX-XX-XXXX"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Date of Birth</label>
                  <input
                    type="date"
                    className="form-input"
                    value={formData.personal_info?.date_of_birth || ''}
                    onChange={(e) => setFormData(prev => ({ 
                      ...prev, 
                      personal_info: { ...prev.personal_info, date_of_birth: e.target.value }
                    }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Address Line 1</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.personal_info?.address_line1 || ''}
                    onChange={(e) => setFormData(prev => ({ 
                      ...prev, 
                      personal_info: { ...prev.personal_info, address_line1: e.target.value }
                    }))}
                  />
                </div>

                <h4>Financial Information</h4>
                <div className="form-group">
                  <label className="form-label">Annual Income</label>
                  <input
                    type="number"
                    className="form-input"
                    value={formData.financial_info?.annual_income || ''}
                    onChange={(e) => setFormData(prev => ({ 
                      ...prev, 
                      financial_info: { ...prev.financial_info, annual_income: Number(e.target.value) }
                    }))}
                    min={0}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Employment Status</label>
                  <select
                    className="form-select"
                    value={formData.financial_info?.employment_status || ''}
                    onChange={(e) => setFormData(prev => ({ 
                      ...prev, 
                      financial_info: { ...prev.financial_info, employment_status: e.target.value as EmploymentStatus }
                    }))}
                  >
                    <option value="">Select status</option>
                    {EMPLOYMENT_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>
                        {status.replace('_', ' ')}
                      </option>
                    ))}
                  </select>
                </div>

                {payment && (
                  <div style={{ 
                    background: 'var(--background)', 
                    padding: '1rem', 
                    borderRadius: '0.5rem',
                    marginTop: '1rem'
                  }}>
                    <h4>Payment Calculation</h4>
                    <p>Monthly Payment: <strong>${payment.monthly_payment.toFixed(2)}</strong></p>
                    <p>APR: {(payment.apr * 100).toFixed(2)}%</p>
                    <p>Total Payment: ${payment.total_payment.toFixed(2)}</p>
                    <p>Total Interest: ${payment.total_interest.toFixed(2)}</p>
                  </div>
                )}
              </div>
              <div className="modal-footer">
                <button 
                  type="button" 
                  onClick={() => setShowCreateModal(false)}
                  className="btn btn-secondary"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="btn"
                  disabled={submitting}
                >
                  {submitting ? 'Creating...' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {editingApplication && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Edit Application</h3>
            </div>
            <form onSubmit={handleUpdate}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Amount *</label>
                  <input
                    type="number"
                    className="form-input"
                    value={formData.amount}
                    onChange={(e) => setFormData(prev => ({ ...prev, amount: Number(e.target.value) }))}
                    min={1000}
                    max={100000}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Term (months) *</label>
                  <select
                    className="form-select"
                    value={formData.term_months}
                    onChange={(e) => setFormData(prev => ({ ...prev, term_months: Number(e.target.value) as TermMonths }))}
                    required
                  >
                    {TERM_MONTHS_OPTIONS.map(months => (
                      <option key={months} value={months}>{months} months</option>
                    ))}
                  </select>
                </div>
                <button
                  type="button"
                  onClick={() => handleCalculatePayment(editingApplication.id)}
                  className="btn btn-secondary"
                  disabled={calculating}
                >
                  {calculating ? 'Calculating...' : 'Calculate Payment'}
                </button>
              </div>
              <div className="modal-footer">
                <button 
                  type="button" 
                  onClick={() => setEditingApplication(null)}
                  className="btn btn-secondary"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="btn"
                  disabled={submitting}
                >
                  {submitting ? 'Updating...' : 'Update'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('successfully') ? 'toast-success' : 'toast-error'}`}>
          {toast}
        </div>
      )}
    </div>
  )
}