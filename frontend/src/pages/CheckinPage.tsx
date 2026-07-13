import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_guest, checkin_guest } from '../api-client'
import type { Guest, CheckInRequest } from '../types'

export default function CheckinPage() {
  const { guestId } = useParams<{ guestId: string }>()
  const navigate = useNavigate()
  const [guest, setGuest] = useState<Guest | null>(null)
  const [loading, setLoading] = useState(true)
  const [form, setForm] = useState<CheckInRequest>({ room_id: '' })
  const [submitting, setSubmitting] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

  useEffect(() => {
    if (guestId) {
      loadGuest()
    }
  }, [guestId])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const loadGuest = async () => {
    if (!guestId) return
    try {
      const guestData = await get_guest(guestId)
      setGuest(guestData)
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!guestId) return
    setSubmitting(true)
    try {
      await checkin_guest(guestId, form)
      setToast('Guest checked in successfully')
      setTimeout(() => navigate('/guests'), 2000)
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="page-container">
        <div className="loading">
          <div className="spinner"></div>
          Loading guest...
        </div>
      </div>
    )
  }

  if (!guest) {
    return (
      <div className="page-container">
        <div className="empty-state">
          Guest not found
        </div>
      </div>
    )
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">Check In Guest</h1>
        <button 
          className="btn btn-secondary"
          onClick={() => navigate(-1)}
        >
          Back
        </button>
      </div>

      <div className="card">
        <div style={{ padding: '24px' }}>
          <h3 style={{ marginBottom: '16px' }}>Guest Information</h3>
          <p><strong>Name:</strong> {guest.first_name} {guest.last_name}</p>
          <p><strong>Email:</strong> {guest.email}</p>
          <p><strong>Phone:</strong> {guest.phone || 'Not provided'}</p>
        </div>
      </div>

      <div className="card" style={{ marginTop: '24px' }}>
        <form onSubmit={handleSubmit} style={{ padding: '24px' }}>
          <h3 style={{ marginBottom: '16px' }}>Check-In Details</h3>
          
          <div className="form-group">
            <label className="form-label">Room ID *</label>
            <input
              type="text"
              className="form-input"
              value={form.room_id}
              onChange={(e) => setForm({ ...form, room_id: e.target.value })}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Notes</label>
            <textarea
              className="form-input"
              value={form.notes || ''}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              rows={3}
              placeholder="Optional check-in notes..."
            />
          </div>

          <div style={{ display: 'flex', gap: '12px', marginTop: '24px' }}>
            <button 
              type="button"
              className="btn btn-secondary"
              onClick={() => navigate(-1)}
            >
              Cancel
            </button>
            <button 
              type="submit"
              className="btn btn-success"
              disabled={submitting}
            >
              {submitting ? 'Checking In...' : 'Check In'}
            </button>
          </div>
        </form>
      </div>

      {toast && (
        <div className="toast">
          {toast}
        </div>
      )}
    </div>
  )
}