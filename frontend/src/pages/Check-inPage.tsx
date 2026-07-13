import { useState } from 'react'
import { check_in_reservation } from '../api-client'
import type { CheckInRequest } from '../types'

interface CheckInPageProps {
  reservationId: string;
  onSuccess: () => void;
  onCancel: () => void;
}

export default function CheckInPage({ reservationId, onSuccess, onCancel }: CheckInPageProps) {
  const [form, setForm] = useState<CheckInRequest>({
    staff_id: 'staff-123',
    notes: ''
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    try {
      await check_in_reservation(reservationId, form)
      onSuccess()
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="modal-backdrop">
      <div className="modal">
        <div className="modal-header">
          <h2 className="modal-title">Check-in Guest</h2>
          <button onClick={onCancel}>×</button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            {error && <div className="error">{error}</div>}
            
            <div className="form-group">
              <label className="form-label">Staff ID *</label>
              <input
                className="form-input"
                type="text"
                value={form.staff_id}
                onChange={(e) => setForm({ ...form, staff_id: e.target.value })}
                required
              />
            </div>
            
            <div className="form-group">
              <label className="form-label">Notes</label>
              <textarea
                className="form-input form-textarea"
                value={form.notes || ''}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="Any special notes for check-in..."
              />
            </div>
          </div>
          
          <div className="modal-footer">
            <button type="button" className="button button-secondary" onClick={onCancel}>
              Cancel
            </button>
            <button type="submit" className="button" disabled={loading}>
              {loading ? 'Checking In...' : 'Check In'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}