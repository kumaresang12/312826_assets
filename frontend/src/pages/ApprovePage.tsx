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
  const [form, setForm] = useState({
    approved_amount: 0,
    interest_rate: 12,
    tenure_months: 0,
    remarks: ''
  })
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!id) return
    const loadApplication = async () => {
      try {
        const data = await get_loan_application(id)
        setApplication(data)
        setForm({
          approved_amount: data.requested_amount,
          interest_rate: 12,
          tenure_months: data.tenure_months,
          remarks: ''
        })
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

  if (loading) return <div className="loading">Loading application...</div>
  if (error) return <div className="empty-state"><p>Error: {error}</p></div>
  if (!application) return <div className="empty-state"><p>Application not found</p></div>

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Approve Application</h1>
        <p className="page-subtitle">Review and approve loan application</p>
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
            <label className="form-label">Approved Amount *</label>
            <input
              type="number"
              className="form-input"
              value={form.approved_amount}
              onChange={(e) => setForm({ ...form, approved_amount: Number(e.target.value) })}
              required
              min="1"
            />
          </div>
          <div className="form-group">
            <label className="form-label">Interest Rate (%) *</label>
            <input
              type="number"
              step="0.01"
              className="form-input"
              value={form.interest_rate}
              onChange={(e) => setForm({ ...form, interest_rate: Number(e.target.value) })}
              required
              min="0"
              max="100"
            />
          </div>
          <div className="form-group">
            <label className="form-label">Tenure (months) *</label>
            <input
              type="number"
              className="form-input"
              value={form.tenure_months}
              onChange={(e) => setForm({ ...form, tenure_months: Number(e.target.value) })}
              required
              min="1"
              max="360"
            />
          </div>
          <div className="form-group">
            <label className="form-label">Remarks</label>
            <textarea
              className="form-textarea"
              value={form.remarks}
              onChange={(e) => setForm({ ...form, remarks: e.target.value })}
            />
          </div>
          <div className="form-actions">
            <button type="button" className="btn btn-secondary" onClick={() => navigate(-1)}>
              Back
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Approving...' : 'Approve Application'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}