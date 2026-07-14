import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_application, approve_application } from '../api-client'
import type { ApplicationResponse } from '../types'

export default function ApprovePage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [application, setApplication] = useState<ApplicationResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  
  const [approvalForm, setApprovalForm] = useState({
    approved_amount: 0,
    interest_rate: 12.0,
    tenure_months: 24,
    notes: ''
  })

  useEffect(() => {
    if (id) {
      loadApplication()
    }
  }, [id])

  const loadApplication = async () => {
    if (!id) return
    
    try {
      setLoading(true)
      const data = await get_application(id)
      setApplication(data)
      setApprovalForm({
        approved_amount: data.loan_amount,
        interest_rate: 12.0,
        tenure_months: data.tenure_months,
        notes: ''
      })
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!id) return

    try {
      setSubmitting(true)
      await approve_application(id, approvalForm)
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
    return (
      <div className="card">
        <div style={{ color: 'var(--danger)' }}>Error: {error}</div>
      </div>
    )
  }

  if (!application) {
    return <div>Application not found</div>
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Approve Application</h1>
        <button className="btn btn-outline" onClick={() => navigate(-1)}>
          Back
        </button>
      </div>

      <div className="card">
        <h3>Application Details</h3>
        <p><strong>Application #:</strong> {application.application_number}</p>
        <p><strong>Customer:</strong> {application.customer_name}</p>
        <p><strong>Requested Amount:</strong> ₹{application.loan_amount.toLocaleString('en-IN')}</p>
        <p><strong>Purpose:</strong> {application.purpose}</p>
        <p><strong>Monthly Income:</strong> ₹{application.monthly_income.toLocaleString('en-IN')}</p>
      </div>

      <div className="card">
        <form onSubmit={handleSubmit}>
          <div className="form-grid form-grid-2">
            <div className="form-group">
              <label className="form-label">Approved Amount *</label>
              <input
                type="number"
                className="form-control"
                value={approvalForm.approved_amount}
                onChange={(e) => setApprovalForm({ ...approvalForm, approved_amount: Number(e.target.value) })}
                min="50000"
                max="2500000"
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Interest Rate (%) *</label>
              <input
                type="number"
                step="0.1"
                className="form-control"
                value={approvalForm.interest_rate}
                onChange={(e) => setApprovalForm({ ...approvalForm, interest_rate: Number(e.target.value) })}
                min="8.0"
                max="24.0"
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Tenure (Months) *</label>
              <select
                className="form-control"
                value={approvalForm.tenure_months}
                onChange={(e) => setApprovalForm({ ...approvalForm, tenure_months: Number(e.target.value) })}
                required
              >
                <option value={12}>12 months</option>
                <option value={18}>18 months</option>
                <option value={24}>24 months</option>
                <option value={36}>36 months</option>
                <option value={48}>48 months</option>
                <option value={60}>60 months</option>
              </select>
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Notes</label>
            <textarea
              className="form-control"
              value={approvalForm.notes}
              onChange={(e) => setApprovalForm({ ...approvalForm, notes: e.target.value })}
              rows={3}
              maxLength={500}
            />
          </div>
          <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
            <button type="button" className="btn btn-outline" onClick={() => navigate(-1)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-success" disabled={submitting}>
              {submitting ? 'Approving...' : 'Approve Application'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}