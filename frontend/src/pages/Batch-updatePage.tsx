import { useState } from 'react'
import { batch_update_submissions } from '../api-client'
import { STATUS_OPTIONS } from '../types'
import type { Status } from '../types'

interface BatchUpdatePageProps {
  selectedIds: string[];
  onComplete: () => void;
}

export default function BatchUpdatePage({ selectedIds, onComplete }: BatchUpdatePageProps) {
  const [status, setStatus] = useState<Status>('submitted')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    try {
      await batch_update_submissions({
        submission_ids: selectedIds,
        status
      })
      onComplete()
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="modal-overlay">
      <div className="modal">
        <div className="modal-header">
          <h2 className="modal-title">Batch Update Status</h2>
          <button onClick={onComplete} className="modal-close">&times;</button>
        </div>
        
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            {error && (
              <div className="toast error" style={{ position: 'relative', marginBottom: '1rem' }}>
                {error}
              </div>
            )}
            
            <p>Update status for {selectedIds.length} selected submissions:</p>
            
            <div className="form-group">
              <label className="form-label">New Status</label>
              <select
                className="select"
                value={status}
                onChange={(e) => setStatus(e.target.value as Status)}
                style={{ width: '100%' }}
              >
                {STATUS_OPTIONS.map(option => (
                  <option key={option} value={option}>
                    {option.charAt(0).toUpperCase() + option.slice(1)}
                  </option>
                ))}
              </select>
            </div>
          </div>
          
          <div className="modal-footer">
            <button type="button" onClick={onComplete} className="btn btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={loading} className="btn btn-primary">
              {loading ? <span className="loading-spinner" /> : 'Update Status'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}