import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { get_bookings, create_booking, update_booking, check_in_guest, check_out_guest, cancel_booking, get_property_rooms } from '../api-client';
import type { BookingResponse, BookingCreateRequest, BookingUpdateRequest, BookingListParams, RoomResponse } from '../types';
import { BOOKING_STATUS_OPTIONS } from '../types';

const DEMO_PROPERTY_ID = '123e4567-e89b-12d3-a456-426614174000';

export default function BookingsPage() {
  const [bookings, setBookings] = useState<BookingResponse[]>([]);
  const [rooms, setRooms] = useState<RoomResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<BookingListParams>({});
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingBooking, setEditingBooking] = useState<BookingResponse | null>(null);
  const [createForm, setCreateForm] = useState<BookingCreateRequest>({
    property_id: DEMO_PROPERTY_ID,
    room_id: '',
    guest_name: '',
    guest_email: '',
    guest_phone: '',
    check_in_date: '',
    check_out_date: '',
    total_guests: 1,
    special_requests: ''
  });
  const [editForm, setEditForm] = useState<BookingUpdateRequest>({});
  const [toast, setToast] = useState<string | null>(null);
  const [updating, setUpdating] = useState<string | null>(null);

  useEffect(() => {
    loadBookings();
    loadRooms();
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadBookings = async () => {
    try {
      setLoading(true);
      const response = await get_bookings(filters);
      setBookings(response.bookings);
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadRooms = async () => {
    try {
      const response = await get_property_rooms(DEMO_PROPERTY_ID, { status: 'available' });
      setRooms(response.rooms);
    } catch (err) {
      console.error('Failed to load rooms:', err);
    }
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const newBooking = await create_booking(createForm);
      setBookings(prev => [...prev, newBooking]);
      setShowCreateModal(false);
      setCreateForm({
        property_id: DEMO_PROPERTY_ID,
        room_id: '',
        guest_name: '',
        guest_email: '',
        guest_phone: '',
        check_in_date: '',
        check_out_date: '',
        total_guests: 1,
        special_requests: ''
      });
      setToast('Booking created successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBooking) return;
    try {
      const updatedBooking = await update_booking(editingBooking.id, editForm);
      setBookings(prev => prev.map(booking => booking.id === editingBooking.id ? updatedBooking : booking));
      setShowEditModal(false);
      setEditingBooking(null);
      setEditForm({});
      setToast('Booking updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleCheckIn = async (bookingId: string) => {
    try {
      setUpdating(bookingId);
      const updatedBooking = await check_in_guest(bookingId);
      setBookings(prev => prev.map(booking => booking.id === bookingId ? updatedBooking : booking));
      setToast('Guest checked in successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setUpdating(null);
    }
  };

  const handleCheckOut = async (bookingId: string) => {
    try {
      setUpdating(bookingId);
      const updatedBooking = await check_out_guest(bookingId);
      setBookings(prev => prev.map(booking => booking.id === bookingId ? updatedBooking : booking));
      setToast('Guest checked out successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setUpdating(null);
    }
  };

  const handleCancel = async (bookingId: string) => {
    const reason = window.prompt('Please provide a reason for cancellation:');
    if (!reason) return;
    
    try {
      setUpdating(bookingId);
      const updatedBooking = await cancel_booking(bookingId, reason);
      setBookings(prev => prev.map(booking => booking.id === bookingId ? updatedBooking : booking));
      setToast('Booking cancelled successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setUpdating(null);
    }
  };

  const openEditModal = (booking: BookingResponse) => {
    setEditingBooking(booking);
    setEditForm({
      room_id: booking.room_id,
      guest_name: booking.guest_name,
      guest_email: booking.guest_email,
      guest_phone: booking.guest_phone,
      check_in_date: booking.check_in_date,
      check_out_date: booking.check_out_date,
      total_guests: booking.total_guests,
      special_requests: booking.special_requests
    });
    setShowEditModal(true);
  };

  const getRoomNumber = (roomId: string) => {
    const room = rooms.find(r => r.id === roomId);
    return room?.number || 'N/A';
  };

  const columns: Column<BookingResponse>[] = [
    { key: 'booking_number', header: 'Booking #' },
    { key: 'guest_name', header: 'Guest Name' },
    { 
      key: 'room_id', 
      header: 'Room',
      render: (value) => getRoomNumber(String(value))
    },
    { key: 'check_in_date', header: 'Check In' },
    { key: 'check_out_date', header: 'Check Out' },
    { 
      key: 'status', 
      header: 'Status',
      render: (value) => <span className={`status-pill status-${value}`}>{String(value)}</span>
    },
    { 
      key: 'total_amount', 
      header: 'Total',
      render: (value) => `$${Number(value).toFixed(2)}`
    },
    { 
      key: 'balance_due', 
      header: 'Balance',
      render: (value) => `$${Number(value).toFixed(2)}`
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button 
            className="btn btn-sm btn-secondary"
            onClick={() => openEditModal(row)}
          >
            Edit
          </button>
          {row.status === 'confirmed' && (
            <button 
              className="btn btn-sm btn-success"
              onClick={() => handleCheckIn(row.id)}
              disabled={updating === row.id}
            >
              {updating === row.id ? 'Processing...' : 'Check In'}
            </button>
          )}
          {row.status === 'checked_in' && (
            <button 
              className="btn btn-sm btn-warning"
              onClick={() => handleCheckOut(row.id)}
              disabled={updating === row.id}
            >
              {updating === row.id ? 'Processing...' : 'Check Out'}
            </button>
          )}
          {(row.status === 'confirmed' || row.status === 'checked_in') && (
            <button 
              className="btn btn-sm btn-danger"
              onClick={() => handleCancel(row.id)}
              disabled={updating === row.id}
            >
              Cancel
            </button>
          )}
        </div>
      )
    }
  ];

  if (loading) return <div className="loading">Loading bookings...</div>;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Bookings</h1>
        <button 
          className="btn btn-primary"
          onClick={() => setShowCreateModal(true)}
        >
          + New Booking
        </button>
      </div>

      {error && <div className="error">{error}</div>}

      <div className="filters">
        <div className="filter-group">
          <label>Status</label>
          <select 
            className="select"
            value={filters.status || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value as any || undefined }))}
          >
            <option value="">All</option>
            {BOOKING_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label>Check In Date</label>
          <input 
            type="date"
            className="input"
            value={filters.check_in_date || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, check_in_date: e.target.value || undefined }))}
          />
        </div>
        <div className="filter-group">
          <label>Check Out Date</label>
          <input 
            type="date"
            className="input"
            value={filters.check_out_date || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, check_out_date: e.target.value || undefined }))}
          />
        </div>
        <div className="filter-group">
          <label>Guest Name</label>
          <input 
            type="text"
            className="input"
            placeholder="Search by guest name"
            value={filters.guest_name || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, guest_name: e.target.value || undefined }))}
          />
        </div>
      </div>

      <DataTable data={bookings} columns={columns} />

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create Booking</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="form-group">
                <label>Room *</label>
                <select 
                  className="select"
                  value={createForm.room_id}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, room_id: e.target.value }))}
                  required
                >
                  <option value="">Select a room</option>
                  {rooms.map(room => (
                    <option key={room.id} value={room.id}>
                      {room.number} - {room.room_type} (${room.base_price}/night)
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>Guest Name *</label>
                <input 
                  type="text"
                  className="input"
                  value={createForm.guest_name}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, guest_name: e.target.value }))}
                  required
                />
              </div>
              <div className="form-group">
                <label>Guest Email *</label>
                <input 
                  type="email"
                  className="input"
                  value={createForm.guest_email}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, guest_email: e.target.value }))}
                  required
                />
              </div>
              <div className="form-group">
                <label>Guest Phone</label>
                <input 
                  type="tel"
                  className="input"
                  value={createForm.guest_phone}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, guest_phone: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label>Check In Date *</label>
                <input 
                  type="date"
                  className="input"
                  value={createForm.check_in_date}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, check_in_date: e.target.value }))}
                  required
                />
              </div>
              <div className="form-group">
                <label>Check Out Date *</label>
                <input 
                  type="date"
                  className="input"
                  value={createForm.check_out_date}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, check_out_date: e.target.value }))}
                  required
                />
              </div>
              <div className="form-group">
                <label>Total Guests *</label>
                <input 
                  type="number"
                  className="input"
                  min="1"
                  value={createForm.total_guests}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, total_guests: Number(e.target.value) }))}
                  required
                />
              </div>
              <div className="form-group">
                <label>Special Requests</label>
                <textarea 
                  className="textarea"
                  value={createForm.special_requests}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, special_requests: e.target.value }))}
                />
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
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

      {showEditModal && editingBooking && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Booking</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="form-group">
                <label>Room</label>
                <select 
                  className="select"
                  value={editForm.room_id || ''}
                  onChange={(e) => setEditForm(prev => ({ ...prev, room_id: e.target.value }))}
                >
                  <option value="">Select a room</option>
                  {rooms.map(room => (
                    <option key={room.id} value={room.id}>
                      {room.number} - {room.room_type} (${room.base_price}/night)
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>Guest Name</label>
                <input 
                  type="text"
                  className="input"
                  value={editForm.guest_name || ''}
                  onChange={(e) => setEditForm(prev => ({ ...prev, guest_name: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label>Guest Email</label>
                <input 
                  type="email"
                  className="input"
                  value={editForm.guest_email || ''}
                  onChange={(e) => setEditForm(prev => ({ ...prev, guest_email: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label>Guest Phone</label>
                <input 
                  type="tel"
                  className="input"
                  value={editForm.guest_phone || ''}
                  onChange={(e) => setEditForm(prev => ({ ...prev, guest_phone: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label>Check In Date</label>
                <input 
                  type="date"
                  className="input"
                  value={editForm.check_in_date || ''}
                  onChange={(e) => setEditForm(prev => ({ ...prev, check_in_date: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label>Check Out Date</label>
                <input 
                  type="date"
                  className="input"
                  value={editForm.check_out_date || ''}
                  onChange={(e) => setEditForm(prev => ({ ...prev, check_out_date: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label>Total Guests</label>
                <input 
                  type="number"
                  className="input"
                  min="1"
                  value={editForm.total_guests || ''}
                  onChange={(e) => setEditForm(prev => ({ ...prev, total_guests: Number(e.target.value) }))}
                />
              </div>
              <div className="form-group">
                <label>Special Requests</label>
                <textarea 
                  className="textarea"
                  value={editForm.special_requests || ''}
                  onChange={(e) => setEditForm(prev => ({ ...prev, special_requests: e.target.value }))}
                />
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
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
        <div className="toast">
          {toast}
        </div>
      )}
    </div>
  );
}