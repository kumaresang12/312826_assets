import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_loan_application, approve_loan_application } from '../api-client'
import type { LoanApplicationResponse } from '../types'

export default function ApprovePage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [application, setApplication] = useState<LoanApplicationResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [form, setForm] = useState({
    approved_amount: 0,
    approved_rate: 12,
    tenure_months: 12,
    comments: ''
  })

  useEffect(() => {
    if (!id) return
    const loadApplication = async () => {
      try {
        setLoading(true)
        const data = await get_loan_application(id)
        setApplication(data)
        setForm(prev => ({
          ...prev,
          approved_amount: data.requested_amount,
          tenure_months: data.tenure_months
        }))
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
      await approve_loan_application(id, form)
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
        <h2 className="page-title">Approve Loan Application</h2>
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
        <h3>Approval Details</h3>
        <form onSubmit={handleSubmit} style={{ marginTop: '1rem' }}>
          <div className="form-group">
            <label className="label">Approved Amount <span className="required">*</span></label>
            <input
              type="number"
              className="input"
              required
              min="0"
              value={form.approved_amount}
              onChange={(e) => setForm(prev => ({ ...prev, approved_amount: Number(e.target.value) }))}
            />
          </div>
          <div className="form-group">
            <label className="label">Approved Interest Rate (%) <span className="required">*</span></label>
            <input
              type="number"
              className="input"
              required
              min="0"
              step="0.1"
              value={form.approved_rate}
              onChange={(e) => setForm(prev => ({ ...prev, approved_rate: Number(e.target.value) }))}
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
            <label className="label">Comments</label>
            <input
              type="text"
              className="input"
              value={form.comments}
              onChange={(e) => setForm(prev => ({ ...prev, comments: e.target.value }))}
            />
          </div>
          <div className="form-actions">
            <button type="button" className="button button-secondary" onClick={() => navigate('/applications')}>
              Cancel
            </button>
            <button type="submit" className="button button-success" disabled={submitting}>
              {submitting ? 'Approving...' : 'Approve Application'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}