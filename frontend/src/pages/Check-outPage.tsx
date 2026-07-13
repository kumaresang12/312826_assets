import { useState } from 'react'
import { check_out_reservation } from '../api-client'
import type { CheckOutRequest } from '../types'

interface CheckOutPageProps {
  reservationId: string;
  onSuccess: () => void;
  onCancel: () => void;
}

export default function CheckOutPage({ reservationId, onSuccess, onCancel }: CheckOutPageProps) {
  const [form, setForm] = useState<CheckOutRequest>({
    staff_id: 'staff-123',
    final_charges: 0,
    notes: ''
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    try {
      await check_out_reservation(reservationId, form)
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
          <h2 className="modal-title">Check-out Guest</h2>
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
              <label className="form-label">Final Charges</label>
              <input
                className="form-input"
                type="number"
                step="0.01"
                min="0"
                value={form.final_charges || ''}
                onChange={(e) => setForm({ ...form, final_charges: Number(e.target.value) })}
                placeholder="0.00"
              />
            </div>
            
            <div className="form-group">
              <label className="form-label">Notes</label>
              <textarea
                className="form-input form-textarea"
                value={form.notes || ''}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="Any special notes for check-out..."
              />
            </div>
          </div>
          
          <div className="modal-footer">
            <button type="button" className="button button-secondary" onClick={onCancel}>
              Cancel
            </button>
            <button type="submit" className="button" disabled={loading}>
              {loading ? 'Checking Out...' : 'Check Out'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}