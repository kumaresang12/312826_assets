import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_loan_application, update_loan_application, submit_loan_application, approve_loan_application, get_customers } from '../api-client'
import type { LoanApplicationResponse, LoanApplicationRequest, CustomerResponse, ApprovalRequest, LoanType } from '../types'
import { LOAN_TYPE_OPTIONS } from '../types'

export default function ApplicationDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [application, setApplication] = useState<LoanApplicationResponse | null>(null)
  const [customers, setCustomers] = useState<CustomerResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [showEditModal, setShowEditModal] = useState(false)
  const [showApprovalModal, setShowApprovalModal] = useState(false)
  const [updating, setUpdating] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [approving, setApproving] = useState(false)

  const [editForm, setEditForm] = useState<LoanApplicationRequest>({
    customer_id: '',
    loan_type: 'personal',
    requested_amount: 0,
    tenure_months: 12,
    purpose: '',
    monthly_income: undefined,
    existing_loans: undefined,
    collateral_value: undefined,
    guarantor_name: '',
    guarantor_phone: ''
  })

  const [approvalForm, setApprovalForm] = useState<ApprovalRequest>({
    approved_amount: 0,
    interest_rate: 0,
    tenure_months: 12,
    comments: ''
  })

  useEffect(() => {
    if (id) {
      loadApplication(id)
      loadCustomers()
    }
  }, [id])

  const loadApplication = async (applicationId: string) => {
    setLoading(true)
    try {
      const data = await get_loan_application(applicationId)
      setApplication(data)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadCustomers = async () => {
    try {
      const response = await get_customers({ page_size: 1000 })
      setCustomers(response.data)
    } catch (e) {
      console.error('Failed to load customers:', e)
    }
  }

  const openEditModal = () => {
    if (!application) return
    setEditForm({
      customer_id: application.customer_id,
      loan_type: application.loan_type,
      requested_amount: application.requested_amount,
      tenure_months: application.tenure_months,
      purpose: application.purpose,
      monthly_income: application.monthly_income,
      existing_loans: application.existing_loans,
      collateral_value: application.collateral_value,
      guarantor_name: application.guarantor_name || '',
      guarantor_phone: application.guarantor_phone || ''
    })
    setShowEditModal(true)
  }

  const openApprovalModal = () => {
    if (!application) return
    setApprovalForm({
      approved_amount: application.requested_amount,
      interest_rate: 12,
      tenure_months: application.tenure_months,
      comments: ''
    })
    setShowApprovalModal(true)
  }

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!application) return
    
    setUpdating(true)
    try {
      const updatedApplication = await update_loan_application(application.id, editForm)
      setApplication(updatedApplication)
      setShowEditModal(false)
      setToast('Application updated successfully')
    } catch (e) {
      setToast((e as Error).message)
    } finally {
      setUpdating(false)
    }
  }

  const handleSubmit = async () => {
    if (!application) return
    
    setSubmitting(true)
    try {
      const updatedApplication = await submit_loan_application(application.id)
      setApplication(updatedApplication)
      setToast('Application submitted successfully')
    } catch (e) {
      setToast((e as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleApproval = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!application) return
    
    setApproving(true)
    try {
      const updatedApplication = await approve_loan_application(application.id, approvalForm)
      setApplication(updatedApplication)
      setShowApprovalModal(false)
      setToast('Application approved successfully')
    } catch (e) {
      setToast((e as Error).message)
    } finally {
      setApproving(false)
    }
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
      draft: 'badge-draft',
      submitted: 'badge-submitted',
      under_review: 'badge-under_review',
      approved: 'badge-approved',
      rejected: 'badge-rejected',
      disbursed: 'badge-disbursed'
    }
    return `badge ${statusMap[status] || 'badge-pending'}`
  }

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="card">
        <div className="error">Error loading application: {error}</div>
      </div>
    )
  }

  if (!application) return null

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Application #{application.application_number}</h1>
          <p className="page-subtitle">{application.customer_name}</p>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>
            Back to Applications
          </button>
          <button className="btn btn-secondary" onClick={openEditModal}>
            Edit Application
          </button>
          {application.status === 'draft' && (
            <button className="btn btn-primary" onClick={handleSubmit} disabled={submitting}>
              {submitting ? 'Submitting...' : 'Submit for Review'}
            </button>
          )}
          {application.status === 'under_review' && (
            <button className="btn btn-success" onClick={openApprovalModal}>
              Approve
            </button>
          )}
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Application Details</h2>
          <span className={getBadgeClass(application.status)}>{application.status.replace('_', ' ')}</span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '2rem' }}>
          <div>
            <h3 style={{ marginBottom: '1rem', color: 'var(--gray-700)' }}>Loan Information</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div>
                <strong>Application Number:</strong> {application.application_number}
              </div>
              <div>
                <strong>Customer:</strong> {application.customer_name}
              </div>
              <div>
                <strong>Loan Type:</strong> {application.loan_type}
              </div>
              <div>
                <strong>Requested Amount:</strong> {formatCurrency(application.requested_amount)}
              </div>
              {application.approved_amount && (
                <div>
                  <strong>Approved Amount:</strong> {formatCurrency(application.approved_amount)}
                </div>
              )}
              <div>
                <strong>Tenure:</strong> {application.tenure_months} months
              </div>
              {application.interest_rate && (
                <div>
                  <strong>Interest Rate:</strong> {application.interest_rate}%
                </div>
              )}
            </div>
          </div>

          <div>
            <h3 style={{ marginBottom: '1rem', color: 'var(--gray-700)' }}>Purpose & Details</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div>
                <strong>Purpose:</strong> {application.purpose}
              </div>
              <div>
                <strong>Monthly Income:</strong> {formatCurrency(application.monthly_income)}
              </div>
              <div>
                <strong>Existing Loans:</strong> {formatCurrency(application.existing_loans)}
              </div>
              <div>
                <strong>Collateral Value:</strong> {formatCurrency(application.collateral_value)}
              </div>
              {application.guarantor_name && (
                <>
                  <div>
                    <strong>Guarantor:</strong> {application.guarantor_name}
                  </div>
                  <div>
                    <strong>Guarantor Phone:</strong> {application.guarantor_phone}
                  </div>
                </>
              )}
            </div>
          </div>

          <div>
            <h3 style={{ marginBottom: '1rem', color: 'var(--gray-700)' }}>Assessment</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div>
                <strong>Risk Score:</strong> {application.risk_score || '-'}
              </div>
              <div>
                <strong>Credit Bureau Score:</strong> {application.credit_bureau_score || '-'}
              </div>
              {application.approval_comments && (
                <div>
                  <strong>Approval Comments:</strong> {application.approval_comments}
                </div>
              )}
            </div>
          </div>

          <div>
            <h3 style={{ marginBottom: '1rem', color: 'var(--gray-700)' }}>Timeline</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div>
                <strong>Created:</strong> {formatDate(application.created_at)}
              </div>
              <div>
                <strong>Last Updated:</strong> {formatDate(application.updated_at)}
              </div>
            </div>
          </div>
        </div>
      </div>

      {showEditModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Edit Application</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleEdit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Customer *</label>
                  <select
                    className="form-input"
                    required
                    value={editForm.customer_id}
                    onChange={(e) => setEditForm({...editForm, customer_id: e.target.value})}
                  >
                    <option value="">Select Customer</option>
                    {customers.map(customer => (
                      <option key={customer.id} value={customer.id}>
                        {customer.first_name} {customer.last_name}
                      </option>
                    ))}
                  </select>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label">Loan Type *</label>
                    <select
                      className="form-input"
                      required
                      value={editForm.loan_type}
                      onChange={(e) => setEditForm({...editForm, loan_type: e.target.value as LoanType})}
                    >
                      {LOAN_TYPE_OPTIONS.map(type => (
                        <option key={type} value={type}>{type}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Requested Amount *</label>
                    <input
                      type="number"
                      className="form-input"
                      required
                      min="0"
                      value={editForm.requested_amount}
                      onChange={(e) => setEditForm({...editForm, requested_amount: Number(e.target.value)})}
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Tenure (Months) *</label>
                  <input
                    type="number"
                    className="form-input"
                    required
                    min="1"
                    max="360"
                    value={editForm.tenure_months}
                    onChange={(e) => setEditForm({...editForm, tenure_months: Number(e.target.value)})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Purpose *</label>
                  <textarea
                    className="textarea"
                    required
                    value={editForm.purpose}
                    onChange={(e) => setEditForm({...editForm, purpose: e.target.value})}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={updating}>
                  {updating ? 'Updating...' : 'Update Application'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showApprovalModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Approve Application</h2>
              <button className="modal-close" onClick={() => setShowApprovalModal(false)}>×</button>
            </div>
            <form onSubmit={handleApproval}>
              <div className="modal-body">
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label">Approved Amount *</label>
                    <input
                      type="number"
                      className="form-input"
                      required
                      min="0"
                      value={approvalForm.approved_amount}
                      onChange={(e) => setApprovalForm({...approvalForm, approved_amount: Number(e.target.value)})}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Interest Rate (%) *</label>
                    <input
                      type="number"
                      className="form-input"
                      required
                      min="0"
                      max="50"
                      step="0.1"
                      value={approvalForm.interest_rate}
                      onChange={(e) => setApprovalForm({...approvalForm, interest_rate: Number(e.target.value)})}
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Tenure (Months) *</label>
                  <input
                    type="number"
                    className="form-input"
                    required
                    min="1"
                    max="360"
                    value={approvalForm.tenure_months}
                    onChange={(e) => setApprovalForm({...approvalForm, tenure_months: Number(e.target.value)})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Comments</label>
                  <textarea
                    className="textarea"
                    value={approvalForm.comments}
                    onChange={(e) => setApprovalForm({...approvalForm, comments: e.target.value})}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowApprovalModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-success" disabled={approving}>
                  {approving ? 'Approving...' : 'Approve Application'}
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