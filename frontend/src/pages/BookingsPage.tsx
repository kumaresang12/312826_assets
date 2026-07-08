import { useState, useEffect } from 'react'
import { get_bookings, create_booking, update_booking, delete_booking } from '../api-client'
import DataTable from '../components/DataTable'
import type { BookingResponse, BookingRequest, BookingListParams } from '../types'
import { BOOKING_STATUS_OPTIONS, VEHICLE_TYPE_OPTIONS } from '../types'

function BookingsPage() {
  const [bookings, setBookings] = useState<BookingResponse[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const [filters, setFilters] = useState<BookingListParams>({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [showModal, setShowModal] = useState(false)
  const [editingBooking, setEditingBooking] = useState<BookingResponse | null>(null)
  const [form, setForm] = useState<BookingRequest>({
    customer_name: '',
    customer_phone: '',
    pickup_address: '',
    dropoff_address: '',
    pickup_lat: 0,
    pickup_lng: 0,
    dropoff_lat: 0,
    dropoff_lng: 0,
    vehicle_type: 'car'
  })

  const loadData = async (params: BookingListParams = {}) => {
    try {
      setLoading(true)
      setError(null)
      const response = await get_bookings({ ...params, page, page_size: pageSize })
      setBookings(response.data)
      setTotal(response.total)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData(filters)
  }, [filters, page, pageSize])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleFilterChange = (key: keyof BookingListParams, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value || undefined }))
    setPage(1)
  }

  const handleCreate = () => {
    setEditingBooking(null)
    setForm({
      customer_name: '',
      customer_phone: '',
      pickup_address: '',
      dropoff_address: '',
      pickup_lat: 0,
      pickup_lng: 0,
      dropoff_lat: 0,
      dropoff_lng: 0,
      vehicle_type: 'car'
    })
    setShowModal(true)
  }

  const handleEdit = (booking: BookingResponse) => {
    setEditingBooking(booking)
    setForm({
      customer_name: booking.customer_name,
      customer_phone: booking.customer_phone,
      customer_email: booking.customer_email || '',
      pickup_address: booking.pickup_address,
      dropoff_address: booking.dropoff_address,
      pickup_lat: booking.pickup_lat,
      pickup_lng: booking.pickup_lng,
      dropoff_lat: booking.dropoff_lat,
      dropoff_lng: booking.dropoff_lng,
      scheduled_at: booking.scheduled_at,
      vehicle_type: booking.vehicle_type,
      notes: booking.notes || ''
    })
    setShowModal(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      if (editingBooking) {
        const updated = await update_booking(editingBooking.id, form)
        setBookings(prev => prev.map(b => b.id === updated.id ? updated : b))
        setToast('Booking updated successfully')
      } else {
        const created = await create_booking(form)
        setBookings(prev => [created, ...prev])
        setToast('Booking created successfully')
      }
      setShowModal(false)
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleDelete = async (booking: BookingResponse) => {
    if (!window.confirm('Are you sure you want to cancel this booking?')) return
    try {
      await delete_booking(booking.id)
      setBookings(prev => prev.filter(b => b.id !== booking.id))
      setToast('Booking cancelled successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const getStatusBadge = (status: string) => {
    const baseClasses = 'badge'
    const statusClasses = {
      pending: 'badge-pending',
      confirmed: 'badge-confirmed',
      in_progress: 'badge-in-progress',
      completed: 'badge-completed',
      cancelled: 'badge-cancelled'
    }
    return `${baseClasses} ${statusClasses[status as keyof typeof statusClasses] || ''}`
  }

  const columns = [
    { key: 'booking_number' as keyof BookingResponse, header: 'Booking #' },
    { key: 'customer_name' as keyof BookingResponse, header: 'Customer' },
    { key: 'pickup_address' as keyof BookingResponse, header: 'Pickup' },
    { key: 'dropoff_address' as keyof BookingResponse, header: 'Dropoff' },
    { 
      key: 'status' as keyof BookingResponse, 
      header: 'Status',
      render: (value: any) => <span className={getStatusBadge(String(value))}>{String(value)}</span>
    },
    { 
      key: 'estimated_fare' as keyof BookingResponse, 
      header: 'Fare',
      render: (value: any) => value ? `$${Number(value).toFixed(2)}` : 'N/A'
    },
    { 
      key: 'created_at' as keyof BookingResponse, 
      header: 'Created',
      render: (value: any) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'id' as keyof BookingResponse,
      header: 'Actions',
      render: (_: any, row: BookingResponse) => (
        <div className="actions">
          <button className="btn btn-sm btn-secondary" onClick={() => handleEdit(row)}>
            ✏️ Edit
          </button>
          <button className="btn btn-sm btn-danger" onClick={() => handleDelete(row)}>
            🗑️ Cancel
          </button>
        </div>
      )
    }
  ]

  if (loading) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Bookings</h1>
        </div>
        <div className="loading">Loading bookings...</div>
      </div>
    )
  }

  return (
    <div>
      {toast && (
        <div className={`toast ${toast.includes('Error') ? 'toast-error' : 'toast-success'}`}>
          {toast}
        </div>
      )}

      <div className="page-header">
        <h1 className="page-title">Bookings</h1>
        <button className="btn btn-primary" onClick={handleCreate}>
          + New Booking
        </button>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select 
            className="select" 
            value={filters.status || ''}
            onChange={(e) => handleFilterChange('status', e.target.value)}
          >
            <option value="">All Statuses</option>
            {BOOKING_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
        
        <div className="filter-group">
          <label className="filter-label">Date From</label>
          <input 
            type="date" 
            className="input"
            value={filters.date_from || ''}
            onChange={(e) => handleFilterChange('date_from', e.target.value)}
          />
        </div>
        
        <div className="filter-group">
          <label className="filter-label">Date To</label>
          <input 
            type="date" 
            className="input"
            value={filters.date_to || ''}
            onChange={(e) => handleFilterChange('date_to', e.target.value)}
          />
        </div>
        
        <div className="filter-group">
          <label className="filter-label">Customer Phone</label>
          <input 
            type="text" 
            className="input"
            placeholder="Search phone..."
            value={filters.customer_id || ''}
            onChange={(e) => handleFilterChange('customer_id', e.target.value)}
          />
        </div>
      </div>

      {error && <div className="error">Error: {error}</div>}

      <div className="card">
        <DataTable 
          data={bookings} 
          columns={columns} 
          emptyMessage="No bookings found"
        />
        
        <div className="pagination">
          <div className="pagination-info">
            Showing {bookings.length} of {total} bookings
          </div>
          <div className="pagination-controls">
            <button 
              className="btn btn-secondary btn-sm"
              disabled={page <= 1}
              onClick={() => setPage(p => p - 1)}
            >
              Previous
            </button>
            <span>Page {page}</span>
            <button 
              className="btn btn-secondary btn-sm"
              disabled={bookings.length < pageSize}
              onClick={() => setPage(p => p + 1)}
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {showModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">
                {editingBooking ? 'Edit Booking' : 'Create Booking'}
              </h2>
            </div>
            <div className="modal-body">
              <form onSubmit={handleSubmit}>
                <div className="form-group">
                  <label className="form-label">Customer Name *</label>
                  <input 
                    type="text" 
                    className="form-input"
                    value={form.customer_name}
                    onChange={(e) => setForm(prev => ({ ...prev, customer_name: e.target.value }))}
                    required
                  />
                </div>
                
                <div className="form-group">
                  <label className="form-label">Customer Phone *</label>
                  <input 
                    type="tel" 
                    className="form-input"
                    value={form.customer_phone}
                    onChange={(e) => setForm(prev => ({ ...prev, customer_phone: e.target.value }))}
                    required
                  />
                </div>
                
                <div className="form-group">
                  <label className="form-label">Customer Email</label>
                  <input 
                    type="email" 
                    className="form-input"
                    value={form.customer_email || ''}
                    onChange={(e) => setForm(prev => ({ ...prev, customer_email: e.target.value }))}
                  />
                </div>
                
                <div className="form-group">
                  <label className="form-label">Pickup Address *</label>
                  <input 
                    type="text" 
                    className="form-input"
                    value={form.pickup_address}
                    onChange={(e) => setForm(prev => ({ ...prev, pickup_address: e.target.value }))}
                    required
                  />
                </div>
                
                <div className="form-group">
                  <label className="form-label">Dropoff Address *</label>
                  <input 
                    type="text" 
                    className="form-input"
                    value={form.dropoff_address}
                    onChange={(e) => setForm(prev => ({ ...prev, dropoff_address: e.target.value }))}
                    required
                  />
                </div>
                
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label">Pickup Latitude *</label>
                    <input 
                      type="number" 
                      step="any"
                      className="form-input"
                      value={form.pickup_lat}
                      onChange={(e) => setForm(prev => ({ ...prev, pickup_lat: Number(e.target.value) }))}
                      required
                    />
                  </div>
                  
                  <div className="form-group">
                    <label className="form-label">Pickup Longitude *</label>
                    <input 
                      type="number" 
                      step="any"
                      className="form-input"
                      value={form.pickup_lng}
                      onChange={(e) => setForm(prev => ({ ...prev, pickup_lng: Number(e.target.value) }))}
                      required
                    />
                  </div>
                </div>
                
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label">Dropoff Latitude *</label>
                    <input 
                      type="number" 
                      step="any"
                      className="form-input"
                      value={form.dropoff_lat}
                      onChange={(e) => setForm(prev => ({ ...prev, dropoff_lat: Number(e.target.value) }))}
                      required
                    />
                  </div>
                  
                  <div className="form-group">
                    <label className="form-label">Dropoff Longitude *</label>
                    <input 
                      type="number" 
                      step="any"
                      className="form-input"
                      value={form.dropoff_lng}
                      onChange={(e) => setForm(prev => ({ ...prev, dropoff_lng: Number(e.target.value) }))}
                      required
                    />
                  </div>
                </div>
                
                <div className="form-group">
                  <label className="form-label">Scheduled At</label>
                  <input 
                    type="datetime-local" 
                    className="form-input"
                    value={form.scheduled_at || ''}
                    onChange={(e) => setForm(prev => ({ ...prev, scheduled_at: e.target.value }))}
                  />
                </div>
                
                <div className="form-group">
                  <label className="form-label">Vehicle Type</label>
                  <select 
                    className="form-input"
                    value={form.vehicle_type}
                    onChange={(e) => setForm(prev => ({ ...prev, vehicle_type: e.target.value as any }))}
                  >
                    {VEHICLE_TYPE_OPTIONS.map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>
                
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea 
                    className="form-input"
                    rows={3}
                    value={form.notes || ''}
                    onChange={(e) => setForm(prev => ({ ...prev, notes: e.target.value }))}
                  />
                </div>
                
                <div className="form-actions">
                  <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary">
                    {editingBooking ? 'Update' : 'Create'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default BookingsPage