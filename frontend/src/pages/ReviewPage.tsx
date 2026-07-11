import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_application, review_application } from '../api-client'
import type { ApplicationResponse, ReviewRequest } from '../types'
import { DECISION_OPTIONS, LOAN_TERM_OPTIONS } from '../types'

export default function ReviewPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [application, setApplication] = useState<ApplicationResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  
  const [reviewForm, setReviewForm] = useState<ReviewRequest>({
    decision: 'approve'
  })

  useEffect(() => {
    const loadApplication = async () => {
      if (!id) return
      
      try {
        setLoading(true)
        const app = await get_application(id)
        setApplication(app)
      } catch (error) {
        setToast((error as Error).message)
      } finally {
        setLoading(false)
      }
    }

    loadApplication()
  }, [id])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 5000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!application) return
    
    try {
      setSubmitting(true)
      await review_application(application.id, reviewForm)
      setToast('Application reviewed successfully')
      setTimeout(() => navigate('/applications'), 1500)
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  const formatCurrency = (amount: number) => {
    return `$${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
  }

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('en-US')
  }

  if (loading) {
    return <div className="loading">Loading application...</div>
  }

  if (!application) {
    return <div className="empty-state">Application not found</div>
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Review Application</h1>
        <p className="page-subtitle">{application.application_number}</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Application Details</h2>
        </div>
        
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', marginBottom: '24px' }}>
          <div>
            <strong>Borrower:</strong> {application.borrower_name}
          </div>
          <div>
            <strong>Email:</strong> {application.email}
          </div>
          <div>
            <strong>Phone:</strong> {application.phone}
          </div>
          <div>
            <strong>Annual Income:</strong> {formatCurrency(application.annual_income)}
          </div>
          <div>
            <strong>Employment:</strong> {application.employment_status.replace('_', ' ')}
          </div>
          <div>
            <strong>Loan Amount:</strong> {formatCurrency(application.loan_amount)}
          </div>
          <div>
            <strong>Purpose:</strong> {application.loan_purpose.replace('_', ' ')}
          </div>
          <div>
            <strong>Term:</strong> {application.loan_term_months} months
          </div>
          <div>
            <strong>Risk Score:</strong> {application.risk_score || 'Not available'}
          </div>
          <div>
            <strong>Status:</strong> <span className={`status-pill status-${application.status}`}>{application.status.replace('_', ' ')}</span>
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Decision *</label>
            <select 
              className="form-select"
              value={reviewForm.decision}
              onChange={(e) => setReviewForm(prev => ({ ...prev, decision: e.target.value as any }))}
              required
              style={{ maxWidth: '200px' }}
            >
              {DECISION_OPTIONS.map(decision => (
                <option key={decision} value={decision}>
                  {decision}
                </option>
              ))}
            </select>
          </div>

          {reviewForm.decision === 'approve' && (
            <>
              <div className="form-group">
                <label className="form-label">Approved Amount *</label>
                <input 
                  type="number"
                  className="form-input"
                  value={reviewForm.approved_amount || ''}
                  onChange={(e) => setReviewForm(prev => ({ ...prev, approved_amount: Number(e.target.value) }))}
                  min="0"
                  required
                  style={{ maxWidth: '200px' }}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Approved Rate (%) *</label>
                <input 
                  type="number"
                  className="form-input"
                  value={reviewForm.approved_rate || ''}
                  onChange={(e) => setReviewForm(prev => ({ ...prev, approved_rate: Number(e.target.value) }))}
                  min="5"
                  max="35"
                  step="0.01"
                  required
                  style={{ maxWidth: '200px' }}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Approved Term (Months) *</label>
                <select 
                  className="form-select"
                  value={reviewForm.approved_term_months || ''}
                  onChange={(e) => setReviewForm(prev => ({ ...prev, approved_term_months: Number(e.target.value) }))}
                  required
                  style={{ maxWidth: '200px' }}
                >
                  <option value="">Select term</option>
                  {LOAN_TERM_OPTIONS.map(term => (
                    <option key={term} value={term}>{term} months</option>
                  ))}
                </select>
              </div>
            </>
          )}

          <div className="form-group">
            <label className="form-label">Review Notes</label>
            <textarea 
              className="form-textarea"
              value={reviewForm.review_notes || ''}
              onChange={(e) => setReviewForm(prev => ({ ...prev, review_notes: e.target.value }))}
              maxLength={1000}
              style={{ maxWidth: '400px' }}
            />
          </div>

          <div style={{ display: 'flex', gap: '16px' }}>
            <button type="button" className="btn btn-secondary" onClick={() => navigate('/applications')}>
              Back
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Submitting...' : 'Submit Review'}
            </button>
          </div>
        </form>
      </div>

      {toast && (
        <div className={`toast ${toast.includes('successfully') ? 'toast-success' : 'toast-error'}`}>
          {toast}
        </div>
      )}
    </div>
  )
}