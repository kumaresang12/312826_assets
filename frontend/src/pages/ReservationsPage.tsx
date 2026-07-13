import { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { get_reservations, create_reservation, update_reservation, delete_reservation, check_in_reservation, check_out_reservation, get_guests, get_rooms } from '../api-client'
import type { ReservationResponse, ReservationRequest, ReservationListParams, GuestResponse, RoomResponse } from '../types'
import { RESERVATION_STATUS_OPTIONS } from '../types'

export default function ReservationsPage() {
  const [reservations, setReservations] = useState<ReservationResponse[]>([])
  const [guests, setGuests] = useState<GuestResponse[]>([])
  const [rooms, setRooms] = useState<RoomResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [showModal, setShowModal] = useState(false)
  const [editReservation, setEditReservation] = useState<ReservationResponse | null>(null)
  const [filters, setFilters] = useState<ReservationListParams>({})
  const [form, setForm] = useState<ReservationRequest>({
    guest_id: '',
    room_id: '',
    check_in_date: '',
    check_out_date: '',
    adults: 1,
    children: 0
  })

  const loadReservations = async (params: ReservationListParams = {}) => {
    try {
      setError(null)
      const data = await get_reservations(params)
      setReservations(data.reservations)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadGuests = async () => {
    try {
      const data = await get_guests()
      setGuests(data.guests)
    } catch (e) {
      console.error('Failed to load guests:', e)
    }
  }

  const loadRooms = async () => {
    try {
      const data = await get_rooms()
      setRooms(data.rooms)
    } catch (e) {
      console.error('Failed to load rooms:', e)
    }
  }

  useEffect(() => {
    loadReservations(filters)
  }, [filters])

  useEffect(() => {
    loadGuests()
    loadRooms()
  }, [])

  const handleCreate = async () => {
    try {
      const newReservation = await create_reservation(form)
      setReservations([newReservation, ...reservations])
      setShowModal(false)
      setForm({ guest_id: '', room_id: '', check_in_date: '', check_out_date: '', adults: 1, children: 0 })
      setToast('Reservation created successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const handleEdit = async () => {
    if (!editReservation) return
    try {
      const updated = await update_reservation(editReservation.id, form)
      setReservations(reservations.map(r => r.id === editReservation.id ? updated : r))
      setShowModal(false)
      setEditReservation(null)
      setToast('Reservation updated successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this reservation?')) return
    try {
      await delete_reservation(id)
      setReservations(reservations.filter(r => r.id !== id))
      setToast('Reservation deleted successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const handleCheckIn = async (id: string) => {
    try {
      const updated = await check_in_reservation(id, { staff_id: 'staff-123' })
      setReservations(reservations.map(r => r.id === id ? updated : r))
      setToast('Guest checked in successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const handleCheckOut = async (id: string) => {
    try {
      const updated = await check_out_reservation(id, { staff_id: 'staff-123' })
      setReservations(reservations.map(r => r.id === id ? updated : r))
      setToast('Guest checked out successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const openCreateModal = () => {
    setForm({ guest_id: '', room_id: '', check_in_date: '', check_out_date: '', adults: 1, children: 0 })
    setEditReservation(null)
    setShowModal(true)
  }

  const openEditModal = (reservation: ReservationResponse) => {
    setForm({
      guest_id: reservation.guest_id,
      room_id: reservation.room_id,
      check_in_date: reservation.check_in_date,
      check_out_date: reservation.check_out_date,
      adults: reservation.adults,
      children: reservation.children,
      special_requests: reservation.special_requests,
      rate: reservation.rate
    })
    setEditReservation(reservation)
    setShowModal(true)
  }

  const columns: Column<ReservationResponse>[] = [
    { key: 'reservation_number', header: 'Reservation #' },
    {
      key: 'guest_id',
      header: 'Guest',
      render: (_, row) => row.guest ? `${row.guest.first_name} ${row.guest.last_name}` : 'Unknown'
    },
    {
      key: 'room_id',
      header: 'Room',
      render: (_, row) => row.room ? row.room.room_number : 'Unknown'
    },
    { key: 'check_in_date', header: 'Check-in' },
    { key: 'check_out_date', header: 'Check-out' },
    {
      key: 'status',
      header: 'Status',
      render: (value) => <span className={`status-pill status-${value}`}>{String(value)}</span>
    },
    {
      key: 'rate',
      header: 'Rate',
      render: (value) => value ? `$${value}` : '-'
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          {row.status === 'confirmed' && (
            <button className="button button-sm" onClick={() => handleCheckIn(row.id)}>
              Check-in
            </button>
          )}
          {row.status === 'checked_in' && (
            <button className="button button-sm" onClick={() => handleCheckOut(row.id)}>
              Check-out
            </button>
          )}
          <button className="button button-sm" onClick={() => openEditModal(row)}>
            ✏️ Edit
          </button>
          <button className="button button-sm button-danger" onClick={() => handleDelete(row.id)}>
            🗑️ Delete
          </button>
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Reservations</h1>
        <button className="button" onClick={openCreateModal}>
          + Add Reservation
        </button>
      </div>

      {error && <div className="error">{error}</div>}

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Room Number</label>
          <input
            className="filter-input"
            type="text"
            placeholder="Search by room..."
            value={filters.room_number || ''}
            onChange={(e) => setFilters({ ...filters, room_number: e.target.value })}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="filter-input"
            value={filters.status || ''}
            onChange={(e) => setFilters({ ...filters, status: e.target.value as any })}
          >
            <option value="">All</option>
            {RESERVATION_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Check-in Date</label>
          <input
            className="filter-input"
            type="date"
            value={filters.check_in_date || ''}
            onChange={(e) => setFilters({ ...filters, check_in_date: e.target.value })}
          />
        </div>
      </div>

      <DataTable
        data={reservations}
        columns={columns}
        loading={loading}
        emptyMessage="No reservations found"
      />

      {showModal && (
        <div className="modal-backdrop" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editReservation ? 'Edit Reservation' : 'Add Reservation'}</h2>
              <button onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Guest *</label>
                <select
                  className="form-input"
                  value={form.guest_id}
                  onChange={(e) => setForm({ ...form, guest_id: e.target.value })}
                  required
                >
                  <option value="">Select a guest</option>
                  {guests.map(guest => (
                    <option key={guest.id} value={guest.id}>
                      {guest.first_name} {guest.last_name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Room *</label>
                <select
                  className="form-input"
                  value={form.room_id}
                  onChange={(e) => setForm({ ...form, room_id: e.target.value })}
                  required
                >
                  <option value="">Select a room</option>
                  {rooms.filter(r => r.status === 'available').map(room => (
                    <option key={room.id} value={room.id}>
                      {room.room_number} - {room.room_type} (${room.rate})
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Check-in Date *</label>
                <input
                  className="form-input"
                  type="date"
                  value={form.check_in_date}
                  onChange={(e) => setForm({ ...form, check_in_date: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Check-out Date *</label>
                <input
                  className="form-input"
                  type="date"
                  value={form.check_out_date}
                  onChange={(e) => setForm({ ...form, check_out_date: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Adults *</label>
                <input
                  className="form-input"
                  type="number"
                  min="1"
                  value={form.adults}
                  onChange={(e) => setForm({ ...form, adults: Number(e.target.value) })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Children</label>
                <input
                  className="form-input"
                  type="number"
                  min="0"
                  value={form.children}
                  onChange={(e) => setForm({ ...form, children: Number(e.target.value) })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Rate</label>
                <input
                  className="form-input"
                  type="number"
                  step="0.01"
                  min="0"
                  value={form.rate || ''}
                  onChange={(e) => setForm({ ...form, rate: Number(e.target.value) })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Special Requests</label>
                <textarea
                  className="form-input form-textarea"
                  value={form.special_requests || ''}
                  onChange={(e) => setForm({ ...form, special_requests: e.target.value })}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="button button-secondary" onClick={() => setShowModal(false)}>
                Cancel
              </button>
              <button 
                className="button" 
                onClick={editReservation ? handleEdit : handleCreate}
              >
                {editReservation ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast toast-success">
          {toast}
          <button onClick={() => setToast(null)}>×</button>
        </div>
      )}
    </div>
  )
}