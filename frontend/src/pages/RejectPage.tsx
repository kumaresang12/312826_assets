import { useState, useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { reject_leave_request } from '../api-client'
import type { LeaveRequestResponse, ApprovalRequest } from '../types'

export default function RejectPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const [request, setRequest] = useState<LeaveRequestResponse | null>(null)
  const [rejectForm, setRejectForm] = useState<ApprovalRequest>({ comments: '' })
  const [toast, setToast] = useState<string | null>(null)
  const [rejecting, setRejecting] = useState(false)

  useEffect(() => {
    if (location.state?.request) {
      setRequest(location.state.request as LeaveRequestResponse)
    } else {
      navigate('/approvals')
    }
  }, [location.state, navigate])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleRejectSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!request) return

    try {
      setRejecting(true)
      await reject_leave_request(request.id, rejectForm)
      setToast('Leave request rejected successfully')
      setTimeout(() => navigate('/approvals'), 2000)
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setRejecting(false)
    }
  }

  if (!request) {
    return (
      <div className="loading">Loading...</div>
    )
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Reject Leave Request</h1>
        <button className="btn btn-secondary" onClick={() => navigate('/approvals')}>
          ← Back to Approvals
        </button>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Rejection Details</h2>
        </div>
        <div className="card-content">
          <div style={{ marginBottom: '2rem', padding: '1rem', background: 'var(--bg-accent)', borderRadius: 'var(--radius-sm)' }}>
            <h3>Request Summary</h3>
            <p><strong>Employee:</strong> {request.employee_name}</p>
            <p><strong>Leave Type:</strong> {request.leave_type}</p>
            <p><strong>Dates:</strong> {request.start_date} to {request.end_date}</p>
            <p><strong>Total Days:</strong> {request.total_days}</p>
            <p><strong>Reason:</strong> {request.reason}</p>
          </div>

          <form onSubmit={handleRejectSubmit}>
            <div className="form-group">
              <label className="form-label">Rejection Comments <span className="form-required">*</span></label>
              <textarea
                className="textarea"
                rows={6}
                maxLength={1000}
                value={rejectForm.comments}
                onChange={(e) => setRejectForm(prev => ({ ...prev, comments: e.target.value }))}
                placeholder="Please provide detailed reasons for rejecting this leave request..."
                required
              />
              <small style={{ color: 'var(--text-muted)' }}>
                These comments will be visible to the employee. Please be constructive and professional.
              </small>
            </div>

            <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end', marginTop: '2rem' }}>
              <button 
                type="button" 
                className="btn btn-secondary" 
                onClick={() => navigate('/approvals')}
              >
                Cancel
              </button>
              <button 
                type="submit" 
                className="btn btn-error" 
                disabled={rejecting}
              >
                {rejecting ? 'Rejecting...' : 'Reject Request'}
              </button>
            </div>
          </form>
        </div>
      </div>

      {toast && (
        <div className={`toast ${toast.includes('Error') ? 'toast-error' : 'toast-success'}`}>
          {toast}
        </div>
      )}
    </div>
  )
}