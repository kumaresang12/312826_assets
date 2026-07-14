import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_application, reject_application } from '../api-client'
import type { ApplicationResponse } from '../types'
import { REJECTION_REASON_OPTIONS } from '../types'

export default function RejectPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [application, setApplication] = useState<ApplicationResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  
  const [rejectionForm, setRejectionForm] = useState({
    rejection_reason: 'insufficient_income' as any,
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
      await reject_application(id, rejectionForm)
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
        <h1 className="page-title">Reject Application</h1>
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
          <div className="form-group">
            <label className="form-label">Rejection Reason *</label>
            <select
              className="form-control"
              value={rejectionForm.rejection_reason}
              onChange={(e) => setRejectionForm({ ...rejectionForm, rejection_reason: e.target.value as any })}
              required
            >
              {REJECTION_REASON_OPTIONS.map(reason => (
                <option key={reason} value={reason}>{reason.replace('_', ' ')}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Notes</label>
            <textarea
              className="form-control"
              value={rejectionForm.notes}
              onChange={(e) => setRejectionForm({ ...rejectionForm, notes: e.target.value })}
              rows={3}
              maxLength={500}
            />
          </div>
          <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
            <button type="button" className="btn btn-outline" onClick={() => navigate(-1)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-danger" disabled={submitting}>
              {submitting ? 'Rejecting...' : 'Reject Application'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}