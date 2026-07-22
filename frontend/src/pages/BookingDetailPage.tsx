import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_booking, update_booking, cancel_booking } from '../api-client'
import type { BookingResponse, BookingUpdateRequest } from '../types'
import { BOOKING_STATUS_OPTIONS } from '../types'

export default function BookingDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [booking, setBooking] = useState<BookingResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [editModalOpen, setEditModalOpen] = useState(false)
  const [form, setForm] = useState<BookingUpdateRequest>({})
  const [toast, setToast] = useState<string | null>(null)

  useEffect(() => {
    const loadBooking = async () => {
      if (!id) return
      try {
        setLoading(true)
        const data = await get_booking(id)
        setBooking(data)
      } catch (err) {
        setError((err as Error).message)
      } finally {
        setLoading(false)
      }
    }

    loadBooking()
  }, [id])

  const handleEdit = () => {
    if (!booking) return
    setForm({
      trip_date: booking.trip_date,
      passenger_name: booking.passenger_name,
      passenger_email: booking.passenger_email,
      passenger_phone: booking.passenger_phone || undefined,
      passenger_count: booking.passenger_count,
      accessibility_required: booking.accessibility_required,
      pickup_location: booking.pickup_location || undefined,
      dropoff_location: booking.dropoff_location || undefined,
      special_requests: booking.special_requests || undefined,
      status: booking.status
    })
    setEditModalOpen(true)
  }

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!id) return
    try {
      const updated = await update_booking(id, form)
      setBooking(updated)
      setEditModalOpen(false)
      setToast('Booking updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleCancel = async () => {
    if (!id || !window.confirm('Are you sure you want to cancel this booking?')) return
    try {
      await cancel_booking(id)
      navigate('/bookings')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  if (loading) return <div className="loading">Loading booking...</div>
  if (error) return <div className="error">Error loading booking: {error}</div>
  if (!booking) return <div className="error">Booking not found</div>

  return (
    <div className="detail-page">
      <div className="detail-header">
        <h2>{booking.booking_number}</h2>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate('/bookings')}>
            Back
          </button>
          <button className="btn btn-primary" onClick={handleEdit}>
            Edit
          </button>
          <button className="btn btn-danger" onClick={handleCancel}>
            Cancel
          </button>
        </div>
      </div>

      <div className="card">
        <div className="card-content">
          <div className="detail-grid">
            <div className="detail-field">
              <div className="detail-field-label">Status</div>
              <div className="detail-field-value">
                <span className={`pill pill-${booking.status}`}>{booking.status}</span>
              </div>
            </div>
            <div className="detail-field">
              <div className="detail-field-label">Route</div>
              <div className="detail-field-value">{booking.route_name}</div>
            </div>
            <div className="detail-field">
              <div className="detail-field-label">Trip Date</div>
              <div className="detail-field-value">{new Date(booking.trip_date).toLocaleDateString()}</div>
            </div>
            <div className="detail-field">
              <div className="detail-field-label">Passenger Name</div>
              <div className="detail-field-value">{booking.passenger_name}</div>
            </div>
            <div className="detail-field">
              <div className="detail-field-label">Passenger Email</div>
              <div className="detail-field-value">{booking.passenger_email}</div>
            </div>
            <div className="detail-field">
              <div className="detail-field-label">Passenger Phone</div>
              <div className="detail-field-value">{booking.passenger_phone || 'N/A'}</div>
            </div>
            <div className="detail-field">
              <div className="detail-field-label">Passenger Count</div>
              <div className="detail-field-value">{booking.passenger_count}</div>
            </div>
            <div className="detail-field">
              <div className="detail-field-label">Accessibility Required</div>
              <div className="detail-field-value">
                {booking.accessibility_required ? <span className="accessibility-icon">♿ Yes</span> : 'No'}
              </div>
            </div>
            <div className="detail-field">
              <div className="detail-field-label">Pickup Location</div>
              <div className="detail-field-value">{booking.pickup_location || 'N/A'}</div>
            </div>
            <div className="detail-field">
              <div className="detail-field-label">Dropoff Location</div>
              <div className="detail-field-value">{booking.dropoff_location || 'N/A'}</div>
            </div>
            <div className="detail-field">
              <div className="detail-field-label">Special Requests</div>
              <div className="detail-field-value">{booking.special_requests || 'N/A'}</div>
            </div>
            <div className="detail-field">
              <div className="detail-field-label">Created At</div>
              <div className="detail-field-value">{new Date(booking.created_at).toLocaleString()}</div>
            </div>
          </div>
        </div>
      </div>

      {editModalOpen && (
        <div className="modal-overlay" onClick={() => setEditModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Booking</h3>
              <button className="btn btn-secondary" onClick={() => setEditModalOpen(false)}>×</button>
            </div>
            <form onSubmit={handleUpdate}>
              <div className="modal-content">
                <div className="form-group">
                  <label className="form-label">Trip Date</label>
                  <input
                    type="date"
                    className="form-input"
                    value={form.trip_date || ''}
                    onChange={e => setForm({ ...form, trip_date: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Passenger Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.passenger_name || ''}
                    onChange={e => setForm({ ...form, passenger_name: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Passenger Email</label>
                  <input
                    type="email"
                    className="form-input"
                    value={form.passenger_email || ''}
                    onChange={e => setForm({ ...form, passenger_email: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Passenger Phone</label>
                  <input
                    type="tel"
                    className="form-input"
                    value={form.passenger_phone || ''}
                    onChange={e => setForm({ ...form, passenger_phone: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Passenger Count</label>
                  <input
                    type="number"
                    min="1"
                    max="20"
                    className="form-input"
                    value={form.passenger_count || ''}
                    onChange={e => setForm({ ...form, passenger_count: Number(e.target.value) })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-checkbox-label">
                    <input
                      type="checkbox"
                      className="form-checkbox"
                      checked={form.accessibility_required || false}
                      onChange={e => setForm({ ...form, accessibility_required: e.target.checked })}
                    />
                    Accessibility Required
                  </label>
                </div>
                <div className="form-group">
                  <label className="form-label">Pickup Location</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.pickup_location || ''}
                    onChange={e => setForm({ ...form, pickup_location: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Dropoff Location</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.dropoff_location || ''}
                    onChange={e => setForm({ ...form, dropoff_location: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Special Requests</label>
                  <textarea
                    className="form-textarea"
                    value={form.special_requests || ''}
                    onChange={e => setForm({ ...form, special_requests: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-select"
                    value={form.status || ''}
                    onChange={e => setForm({ ...form, status: e.target.value as any })}
                  >
                    {BOOKING_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setEditModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update Booking
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('successfully') ? 'success' : 'error'}`}>
          {toast}
          <button onClick={() => setToast(null)} style={{ marginLeft: '1rem', background: 'none', border: 'none' }}>×</button>
        </div>
      )}
    </div>
  )
}