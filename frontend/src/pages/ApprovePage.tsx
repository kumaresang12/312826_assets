import { useState } from 'react'
import { approve_leave_request } from '../api-client'
import type { ApproveRequestPayload } from '../types'

interface ApprovePageProps {
  requestId: string;
  onSuccess: () => void;
  onCancel: () => void;
}

export default function ApprovePage({ requestId, onSuccess, onCancel }: ApprovePageProps) {
  const [form, setForm] = useState<ApproveRequestPayload>({ comments: '' })
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    setError(null)

    try {
      await approve_leave_request(requestId, form)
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
          <h3 className="modal-title">Approve Leave Request</h3>
          <button className="modal-close" onClick={onCancel}>×</button>
        </div>
        
        <form onSubmit={handleSubmit}>
          <div className="modal-content">
            {error && <div className="error">{error}</div>}
            
            <div className="form-group">
              <label className="form-label">Approval Comments</label>
              <textarea
                className="textarea form-input"
                value={form.comments}
                onChange={(e) => setForm(prev => ({...prev, comments: e.target.value}))}
                placeholder="Optional comments for approval"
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
              className="btn btn-success"
              disabled={submitting}
            >
              {submitting ? 'Approving...' : 'Approve Request'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}