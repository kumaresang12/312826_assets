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
  const [form, setForm] = useState({
    rejection_reason: ''
  })
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!id) return
    const loadApplication = async () => {
      try {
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
      await reject_loan_application(id, form)
      navigate('/applications')
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) return <div className="loading">Loading application...</div>
  if (error) return <div className="empty-state"><p>Error: {error}</p></div>
  if (!application) return <div className="empty-state"><p>Application not found</p></div>

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Reject Application</h1>
        <p className="page-subtitle">Provide rejection reason for loan application</p>
      </div>

      <div className="card">
        <h3>Application Details</h3>
        <p><strong>Application #:</strong> {application.application_number}</p>
        <p><strong>Customer:</strong> {application.customer_name}</p>
        <p><strong>Loan Type:</strong> {application.loan_type.toUpperCase()}</p>
        <p><strong>Requested Amount:</strong> ₹{application.requested_amount.toLocaleString('en-IN')}</p>
        <p><strong>Tenure:</strong> {application.tenure_months} months</p>
        <p><strong>Purpose:</strong> {application.purpose}</p>
      </div>

      <div className="card">
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Rejection Reason *</label>
            <textarea
              className="form-textarea"
              value={form.rejection_reason}
              onChange={(e) => setForm({ ...form, rejection_reason: e.target.value })}
              required
              placeholder="Please provide a detailed reason for rejecting this application..."
            />
          </div>
          <div className="form-actions">
            <button type="button" className="btn btn-secondary" onClick={() => navigate(-1)}>
              Back
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Rejecting...' : 'Reject Application'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}