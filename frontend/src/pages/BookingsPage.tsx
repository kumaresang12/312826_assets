import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import DataTable from '../components/DataTable'
import { get_bookings, create_booking, update_booking, cancel_booking, get_routes } from '../api-client'
import type { BookingResponse, BookingCreateRequest, BookingUpdateRequest, BookingListParams, RouteResponse } from '../types'
import { BOOKING_STATUS_OPTIONS } from '../types'

export default function BookingsPage() {
  const navigate = useNavigate()
  const [bookings, setBookings] = useState<BookingResponse[]>([])
  const [routes, setRoutes] = useState<RouteResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filters, setFilters] = useState<BookingListParams>({})
  const [createModalOpen, setCreateModalOpen] = useState(false)
  const [editModalOpen, setEditModalOpen] = useState(false)
  const [editingBooking, setEditingBooking] = useState<BookingResponse | null>(null)
  const [createForm, setCreateForm] = useState<BookingCreateRequest>({
    route_id: '',
    trip_date: '',
    passenger_name: '',
    passenger_email: '',
    passenger_count: 1,
    accessibility_required: false
  })
  const [editForm, setEditForm] = useState<BookingUpdateRequest>({})
  const [toast, setToast] = useState<string | null>(null)

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true)
        const [bookingsData, routesData] = await Promise.all([
          get_bookings(filters),
          get_routes()
        ])
        setBookings(bookingsData.data)
        setRoutes(routesData.data)
      } catch (err) {
        setError((err as Error).message)
      } finally {
        setLoading(false)
      }
    }

    loadData()
  }, [filters])

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newBooking = await create_booking(createForm)
      setBookings([...bookings, newBooking])
      setCreateModalOpen(false)
      setCreateForm({
        route_id: '',
        trip_date: '',
        passenger_name: '',
        passenger_email: '',
        passenger_count: 1,
        accessibility_required: false
      })
      setToast('Booking created successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleEdit = (booking: BookingResponse) => {
    setEditingBooking(booking)
    setEditForm({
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
    if (!editingBooking) return
    try {
      const updated = await update_booking(editingBooking.id, editForm)
      setBookings(bookings.map(b => b.id === updated.id ? updated : b))
      setEditModalOpen(false)
      setEditingBooking(null)
      setToast('Booking updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleCancel = async (booking: BookingResponse) => {
    if (!window.confirm('Are you sure you want to cancel this booking?')) return
    try {
      await cancel_booking(booking.id)
      const updated = { ...booking, status: 'cancelled' as const }
      setBookings(bookings.map(b => b.id === updated.id ? updated : b))
      setToast('Booking cancelled successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleStatusUpdate = async (booking: BookingResponse, status: string) => {
    try {
      const updated = await update_booking(booking.id, { status: status as any })
      setBookings(bookings.map(b => b.id === updated.id ? updated : b))
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const columns = [
    { key: 'booking_number' as keyof BookingResponse, header: 'Booking Number' },
    { key: 'passenger_name' as keyof BookingResponse, header: 'Passenger Name' },
    { key: 'passenger_email' as keyof BookingResponse, header: 'Email' },
    { key: 'route_name' as keyof BookingResponse, header: 'Route' },
    {
      key: 'trip_date' as keyof BookingResponse,
      header: 'Trip Date',
      render: (value: any) => new Date(value).toLocaleDateString()
    },
    { key: 'passenger_count' as keyof BookingResponse, header: 'Passengers' },
    {
      key: 'status' as keyof BookingResponse,
      header: 'Status',
      render: (value: any, row: BookingResponse) => (
        <select
          className={`pill pill-${value}`}
          value={value}
          onChange={e => handleStatusUpdate(row, e.target.value)}
        >
          {BOOKING_STATUS_OPTIONS.map(status => (
            <option key={status} value={status}>{status}</option>
          ))}
        </select>
      )
    },
    {
      key: 'id' as keyof BookingResponse,
      header: 'Actions',
      render: (_value: any, row: BookingResponse) => (
        <div className="table-actions">
          <button className="btn btn-secondary btn-icon" onClick={() => navigate(`/bookings/${row.id}`)}>
            👁
          </button>
          <button className="btn btn-secondary btn-icon" onClick={() => handleEdit(row)}>
            ✏️
          </button>
          <button className="btn btn-danger btn-icon" onClick={() => handleCancel(row)}>
            ❌
          </button>
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Bookings</h3>
          <button className="btn btn-primary" onClick={() => setCreateModalOpen(true)}>
            + Add Booking
          </button>
        </div>
        
        <div className="card-content">
          <div className="filters">
            <div className="filter-group">
              <label className="filter-label">Status</label>
              <select
                className="select"
                value={filters.status || ''}
                onChange={e => setFilters({ ...filters, status: e.target.value as any || undefined })}
              >
                <option value="">All statuses</option>
                {BOOKING_STATUS_OPTIONS.map(status => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </select>
            </div>
            <div className="filter-group">
              <label className="filter-label">Passenger Email</label>
              <input
                type="email"
                className="input"
                placeholder="Filter by email"
                value={filters.passenger_email || ''}
                onChange={e => setFilters({ ...filters, passenger_email: e.target.value || undefined })}
              />
            </div>
            <div className="filter-group">
              <label className="filter-label">Route</label>
              <select
                className="select"
                value={filters.route_id || ''}
                onChange={e => setFilters({ ...filters, route_id: e.target.value || undefined })}
              >
                <option value="">All routes</option>
                {routes.map(route => (
                  <option key={route.id} value={route.id}>{route.name}</option>
                ))}
              </select>
            </div>
          </div>

          {error && <div className="error">{error}</div>}
          
          <DataTable
            data={bookings}
            columns={columns}
            loading={loading}
            emptyMessage="No bookings found"
          />
        </div>
      </div>

      {createModalOpen && (
        <div className="modal-overlay" onClick={() => setCreateModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Create Booking</h3>
              <button className="btn btn-secondary" onClick={() => setCreateModalOpen(false)}>×</button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="modal-content">
                <div className="form-group">
                  <label className="form-label">Route *</label>
                  <select
                    className="form-select"
                    value={createForm.route_id}
                    onChange={e => setCreateForm({ ...createForm, route_id: e.target.value })}
                    required
                  >
                    <option value="">Select route</option>
                    {routes.map(route => (
                      <option key={route.id} value={route.id}>{route.name}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Trip Date *</label>
                  <input
                    type="date"
                    className="form-input"
                    value={createForm.trip_date}
                    onChange={e => setCreateForm({ ...createForm, trip_date: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Passenger Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.passenger_name}
                    onChange={e => setCreateForm({ ...createForm, passenger_name: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Passenger Email *</label>
                  <input
                    type="email"
                    className="form-input"
                    value={createForm.passenger_email}
                    onChange={e => setCreateForm({ ...createForm, passenger_email: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Passenger Phone</label>
                  <input
                    type="tel"
                    className="form-input"
                    value={createForm.passenger_phone || ''}
                    onChange={e => setCreateForm({ ...createForm, passenger_phone: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Passenger Count *</label>
                  <input
                    type="number"
                    min="1"
                    max="20"
                    className="form-input"
                    value={createForm.passenger_count}
                    onChange={e => setCreateForm({ ...createForm, passenger_count: Number(e.target.value) })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-checkbox-label">
                    <input
                      type="checkbox"
                      className="form-checkbox"
                      checked={createForm.accessibility_required}
                      onChange={e => setCreateForm({ ...createForm, accessibility_required: e.target.checked })}
                    />
                    Accessibility Required
                  </label>
                </div>
                <div className="form-group">
                  <label className="form-label">Pickup Location</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.pickup_location || ''}
                    onChange={e => setCreateForm({ ...createForm, pickup_location: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Dropoff Location</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.dropoff_location || ''}
                    onChange={e => setCreateForm({ ...createForm, dropoff_location: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Special Requests</label>
                  <textarea
                    className="form-textarea"
                    value={createForm.special_requests || ''}
                    onChange={e => setCreateForm({ ...createForm, special_requests: e.target.value })}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setCreateModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create Booking
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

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
                    value={editForm.trip_date || ''}
                    onChange={e => setEditForm({ ...editForm, trip_date: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Passenger Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.passenger_name || ''}
                    onChange={e => setEditForm({ ...editForm, passenger_name: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Passenger Email</label>
                  <input
                    type="email"
                    className="form-input"
                    value={editForm.passenger_email || ''}
                    onChange={e => setEditForm({ ...editForm, passenger_email: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Passenger Phone</label>
                  <input
                    type="tel"
                    className="form-input"
                    value={editForm.passenger_phone || ''}
                    onChange={e => setEditForm({ ...editForm, passenger_phone: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Passenger Count</label>
                  <input
                    type="number"
                    min="1"
                    max="20"
                    className="form-input"
                    value={editForm.passenger_count || ''}
                    onChange={e => setEditForm({ ...editForm, passenger_count: Number(e.target.value) })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-checkbox-label">
                    <input
                      type="checkbox"
                      className="form-checkbox"
                      checked={editForm.accessibility_required || false}
                      onChange={e => setEditForm({ ...editForm, accessibility_required: e.target.checked })}
                    />
                    Accessibility Required
                  </label>
                </div>
                <div className="form-group">
                  <label className="form-label">Pickup Location</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.pickup_location || ''}
                    onChange={e => setEditForm({ ...editForm, pickup_location: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Dropoff Location</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.dropoff_location || ''}
                    onChange={e => setEditForm({ ...editForm, dropoff_location: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Special Requests</label>
                  <textarea
                    className="form-textarea"
                    value={editForm.special_requests || ''}
                    onChange={e => setEditForm({ ...editForm, special_requests: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-select"
                    value={editForm.status || ''}
                    onChange={e => setEditForm({ ...editForm, status: e.target.value as any })}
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