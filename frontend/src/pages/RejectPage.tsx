import { useState } from 'react'
import { reject_leave_request } from '../api-client'
import type { RejectRequestPayload } from '../types'

interface RejectPageProps {
  requestId: string;
  onSuccess: () => void;
  onCancel: () => void;
}

export default function RejectPage({ requestId, onSuccess, onCancel }: RejectPageProps) {
  const [form, setForm] = useState<RejectRequestPayload>({ 
    reason: '',
    comments: ''
  })
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.reason.trim()) {
      setError('Rejection reason is required')
      return
    }

    setSubmitting(true)
    setError(null)

    try {
      await reject_leave_request(requestId, form)
      onSuccess()
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="modal-overlay">
      <div className="modal">
        <div className="modal-header">
          <h3 className="modal-title">Reject Leave Request</h3>
          <button className="modal-close" onClick={onCancel}>×</button>
        </div>
        
        <form onSubmit={handleSubmit}>
          <div className="modal-content">
            {error && <div className="error">{error}</div>}
            
            <div className="form-group">
              <label className="form-label">Rejection Reason *</label>
              <textarea
                className="textarea form-input"
                value={form.reason}
                onChange={(e) => setForm(prev => ({...prev, reason: e.target.value}))}
                placeholder="Please provide a reason for rejection"
                maxLength={500}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Additional Comments</label>
              <textarea
                className="textarea form-input"
                value={form.comments}
                onChange={(e) => setForm(prev => ({...prev, comments: e.target.value}))}
                placeholder="Optional additional comments"
                maxLength={500}
              />
            </div>
          </div>

          <div className="modal-footer">
            <button 
              type="button" 
              className="btn btn-secondary"
              onClick={onCancel}
              disabled={submitting}
            >
              Cancel
            </button>
            <button 
              type="submit" 
              className="btn btn-danger"
              disabled={submitting}
            >
              {submitting ? 'Rejecting...' : 'Reject Request'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}