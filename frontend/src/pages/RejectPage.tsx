import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_loan_application, reject_loan_application } from '../api-client'
import type { LoanApplicationResponse } from '../types'

export default function RejectPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [application, setApplication] = useState<LoanApplicationResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [reason, setReason] = useState('')

  useEffect(() => {
    if (!id) return
    const loadApplication = async () => {
      try {
        setLoading(true)
        const data = await get_loan_application(id)
        setApplication(data)
      } catch (err) {
        setError((err as Error).message)
      } finally {
        setLoading(false)
      }
    }
    loadApplication()
  }, [id])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!id) return
    try {
      setSubmitting(true)
      await reject_loan_application(id, { reason })
      navigate('/applications')
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return <div className="loading">Loading application...</div>
  }

  if (error) {
    return <div className="error">Error: {error}</div>
  }

  if (!application) {
    return <div className="empty-state">Application not found</div>
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0
    }).format(amount)
  }

  return (
    <div>
      <div className="page-header">
        <h2 className="page-title">Reject Loan Application</h2>
        <button className="button button-secondary" onClick={() => navigate('/applications')}>
          Back to Applications
        </button>
      </div>

      <div className="card" style={{ padding: '1.5rem', marginBottom: '1.5rem' }}>
        <h3>Application Details</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1rem', marginTop: '1rem' }}>
          <div>
            <strong>Application Number:</strong> {application.application_number}
          </div>
          <div>
            <strong>Requested Amount:</strong> {formatCurrency(application.requested_amount)}
          </div>
          <div>
            <strong>Purpose:</strong> {application.purpose.replace('_', ' ')}
          </div>
          <div>
            <strong>Tenure:</strong> {application.tenure_months} months
          </div>
          <div>
            <strong>Monthly Income:</strong> {formatCurrency(application.monthly_income)}
          </div>
          <div>
            <strong>Risk Tier:</strong> <span className={`badge badge-${application.risk_tier}`}>{application.risk_tier}</span>
          </div>
        </div>
      </div>

      <div className="card" style={{ padding: '1.5rem' }}>
        <h3>Rejection Details</h3>
        <form onSubmit={handleSubmit} style={{ marginTop: '1rem' }}>
          <div className="form-group">
            <label className="label">Rejection Reason <span className="required">*</span></label>
            <textarea
              className="input"
              required
              rows={4}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Please provide a detailed reason for rejection..."
            />
          </div>
          <div className="form-actions">
            <button type="button" className="button button-secondary" onClick={() => navigate('/applications')}>
              Cancel
            </button>
            <button type="submit" className="button button-error" disabled={submitting}>
              {submitting ? 'Rejecting...' : 'Reject Application'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}