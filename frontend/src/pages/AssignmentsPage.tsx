import { useState, useEffect } from 'react'
import { get_assignments, create_assignment, update_assignment, delete_assignment, get_bookings, get_drivers } from '../api-client'
import DataTable from '../components/DataTable'
import type { AssignmentResponse, AssignmentRequest, AssignmentListParams, BookingResponse, DriverResponse } from '../types'
import { ASSIGNMENT_STATUS_OPTIONS } from '../types'

function AssignmentsPage() {
  const [assignments, setAssignments] = useState<AssignmentResponse[]>([])
  const [bookings, setBookings] = useState<BookingResponse[]>([])
  const [drivers, setDrivers] = useState<DriverResponse[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const [filters, setFilters] = useState<AssignmentListParams>({})
  const [selectedStatuses, setSelectedStatuses] = useState<string[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [showModal, setShowModal] = useState(false)
  const [editingAssignment, setEditingAssignment] = useState<AssignmentResponse | null>(null)
  const [form, setForm] = useState<AssignmentRequest>({
    booking_id: '',
    driver_id: ''
  })

  const loadData = async (params: AssignmentListParams = {}) => {
    try {
      setLoading(true)
      setError(null)
      const [assignmentsResponse, bookingsResponse, driversResponse] = await Promise.all([
        get_assignments({ ...params, page, page_size: pageSize }),
        get_bookings({}),
        get_drivers({})
      ])
      setAssignments(assignmentsResponse.data)
      setTotal(assignmentsResponse.total)
      setBookings(bookingsResponse.data)
      setDrivers(driversResponse.data)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    const filtersWithStatus = { ...filters, status: selectedStatuses.length > 0 ? selectedStatuses as any : undefined }
    loadData(filtersWithStatus)
  }, [filters, selectedStatuses, page, pageSize])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleFilterChange = (key: keyof AssignmentListParams, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value || undefined }))
    setPage(1)
  }

  const handleStatusFilterChange = (status: string, checked: boolean) => {
    if (checked) {
      setSelectedStatuses(prev => [...prev, status])
    } else {
      setSelectedStatuses(prev => prev.filter(s => s !== status))
    }
    setPage(1)
  }

  const handleCreate = () => {
    setEditingAssignment(null)
    setForm({
      booking_id: '',
      driver_id: ''
    })
    setShowModal(true)
  }

  const handleEdit = (assignment: AssignmentResponse) => {
    setEditingAssignment(assignment)
    setForm({
      booking_id: assignment.booking_id,
      driver_id: assignment.driver_id,
      estimated_pickup_time: assignment.estimated_pickup_time,
      estimated_duration: assignment.estimated_duration,
      notes: assignment.notes || ''
    })
    setShowModal(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      if (editingAssignment) {
        const updated = await update_assignment(editingAssignment.id, form)
        setAssignments(prev => prev.map(a => a.id === updated.id ? updated : a))
        setToast('Assignment updated successfully')
      } else {
        const created = await create_assignment(form)
        setAssignments(prev => [created, ...prev])
        setToast('Assignment created successfully')
      }
      setShowModal(false)
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleDelete = async (assignment: AssignmentResponse) => {
    if (!window.confirm('Are you sure you want to cancel this assignment?')) return
    try {
      await delete_assignment(assignment.id)
      setAssignments(prev => prev.filter(a => a.id !== assignment.id))
      setToast('Assignment cancelled successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const getStatusBadge = (status: string) => {
    const baseClasses = 'badge'
    const statusClasses = {
      pending: 'badge-pending',
      accepted: 'badge-confirmed',
      in_progress: 'badge-in-progress',
      completed: 'badge-completed',
      cancelled: 'badge-cancelled'
    }
    return `${baseClasses} ${statusClasses[status as keyof typeof statusClasses] || ''}`
  }

  const getBookingNumber = (bookingId: string) => {
    const booking = bookings.find(b => b.id === bookingId)
    return booking ? booking.booking_number : 'N/A'
  }

  const getDriverName = (driverId: string) => {
    const driver = drivers.find(d => d.id === driverId)
    return driver ? driver.name : 'N/A'
  }

  const columns = [
    { 
      key: 'booking_id' as keyof AssignmentResponse, 
      header: 'Booking #',
      render: (value: any) => getBookingNumber(String(value))
    },
    { 
      key: 'driver_id' as keyof AssignmentResponse, 
      header: 'Driver',
      render: (value: any) => getDriverName(String(value))
    },
    { 
      key: 'status' as keyof AssignmentResponse, 
      header: 'Status',
      render: (value: any) => <span className={getStatusBadge(String(value))}>{String(value)}</span>
    },
    { 
      key: 'assigned_at' as keyof AssignmentResponse, 
      header: 'Assigned At',
      render: (value: any) => new Date(String(value)).toLocaleString()
    },
    { 
      key: 'estimated_pickup_time' as keyof AssignmentResponse, 
      header: 'Est. Pickup',
      render: (value: any) => value ? new Date(String(value)).toLocaleString() : 'N/A'
    },
    {
      key: 'id' as keyof AssignmentResponse,
      header: 'Actions',
      render: (_: any, row: AssignmentResponse) => (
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
          <h1 className="page-title">Assignments</h1>
        </div>
        <div className="loading">Loading assignments...</div>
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
        <h1 className="page-title">Assignments</h1>
        <button className="btn btn-primary" onClick={handleCreate}>
          + Create Assignment
        </button>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginTop: '0.25rem' }}>
            {ASSIGNMENT_STATUS_OPTIONS.map(status => (
              <label key={status} style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                <input 
                  type="checkbox"
                  checked={selectedStatuses.includes(status)}
                  onChange={(e) => handleStatusFilterChange(status, e.target.checked)}
                />
                <span style={{ fontSize: '0.875rem' }}>{status}</span>
              </label>
            ))}
          </div>
        </div>
        
        <div className="filter-group">
          <label className="filter-label">Driver</label>
          <select 
            className="select" 
            value={filters.driver_id || ''}
            onChange={(e) => handleFilterChange('driver_id', e.target.value)}
          >
            <option value="">All Drivers</option>
            {drivers.map(driver => (
              <option key={driver.id} value={driver.id}>{driver.name}</option>
            ))}
          </select>
        </div>
        
        <div className="filter-group">
          <label className="filter-label">Booking</label>
          <select 
            className="select" 
            value={filters.booking_id || ''}
            onChange={(e) => handleFilterChange('booking_id', e.target.value)}
          >
            <option value="">All Bookings</option>
            {bookings.map(booking => (
              <option key={booking.id} value={booking.id}>{booking.booking_number}</option>
            ))}
          </select>
        </div>
      </div>

      {error && <div className="error">Error: {error}</div>}

      <div className="card">
        <DataTable 
          data={assignments} 
          columns={columns} 
          emptyMessage="No assignments found"
        />
        
        <div className="pagination">
          <div className="pagination-info">
            Showing {assignments.length} of {total} assignments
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
              disabled={assignments.length < pageSize}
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
                {editingAssignment ? 'Edit Assignment' : 'Create Assignment'}
              </h2>
            </div>
            <div className="modal-body">
              <form onSubmit={handleSubmit}>
                <div className="form-group">
                  <label className="form-label">Booking *</label>
                  <select 
                    className="form-input"
                    value={form.booking_id}
                    onChange={(e) => setForm(prev => ({ ...prev, booking_id: e.target.value }))}
                    required
                  >
                    <option value="">Select a booking</option>
                    {bookings.filter(b => b.status === 'confirmed').map(booking => (
                      <option key={booking.id} value={booking.id}>
                        {booking.booking_number} - {booking.customer_name}
                      </option>
                    ))}
                  </select>
                </div>
                
                <div className="form-group">
                  <label className="form-label">Driver *</label>
                  <select 
                    className="form-input"
                    value={form.driver_id}
                    onChange={(e) => setForm(prev => ({ ...prev, driver_id: e.target.value }))}
                    required
                  >
                    <option value="">Select a driver</option>
                    {drivers.filter(d => d.status === 'available').map(driver => (
                      <option key={driver.id} value={driver.id}>
                        {driver.name} - {driver.phone}
                      </option>
                    ))}
                  </select>
                </div>
                
                <div className="form-group">
                  <label className="form-label">Estimated Pickup Time</label>
                  <input 
                    type="datetime-local" 
                    className="form-input"
                    value={form.estimated_pickup_time || ''}
                    onChange={(e) => setForm(prev => ({ ...prev, estimated_pickup_time: e.target.value }))}
                  />
                </div>
                
                <div className="form-group">
                  <label className="form-label">Estimated Duration (minutes)</label>
                  <input 
                    type="number" 
                    min="1"
                    className="form-input"
                    value={form.estimated_duration || ''}
                    onChange={(e) => setForm(prev => ({ ...prev, estimated_duration: Number(e.target.value) || undefined }))}
                  />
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
                    {editingAssignment ? 'Update' : 'Create'}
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

export default AssignmentsPage