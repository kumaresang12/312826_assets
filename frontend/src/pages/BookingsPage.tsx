import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { get_bookings, cancel_booking } from '../api-client';
import type { BookingResponse, BookingListParams, BookingStatus, BookingType } from '../types';
import { BOOKING_STATUS_OPTIONS, BOOKING_TYPE_OPTIONS } from '../types';

function BookingsPage() {
  const [bookings, setBookings] = useState<BookingResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState<BookingResponse | null>(null);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelling, setCancelling] = useState<string | null>(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const [filters, setFilters] = useState<BookingListParams>({
    status: searchParams.get('status') as BookingStatus || undefined,
    traveler_email: searchParams.get('traveler_email') || undefined,
    booking_type: searchParams.getAll('booking_type') as BookingType[] || undefined,
    page: 1,
    page_size: 20
  });

  const loadBookings = async () => {
    try {
      setLoading(true);
      const data = await get_bookings(filters);
      setBookings(data.items);
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBookings();
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const updateFilters = (newFilters: Partial<BookingListParams>) => {
    const updated = { ...filters, ...newFilters, page: 1 };
    setFilters(updated);
    
    const params = new URLSearchParams();
    Object.entries(updated).forEach(([key, value]) => {
      if (value && value !== '') {
        if (Array.isArray(value)) {
          value.forEach(v => params.append(key, String(v)));
        } else {
          params.set(key, String(value));
        }
      }
    });
    setSearchParams(params);
  };

  const handleCancel = (booking: BookingResponse) => {
    setSelectedBooking(booking);
    setCancelReason('');
    setShowCancelModal(true);
  };

  const submitCancellation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBooking || !cancelReason.trim()) return;

    setCancelling(selectedBooking.id);
    try {
      const updated = await cancel_booking(selectedBooking.id, { reason: cancelReason });
      setBookings(bookings.map(b => b.id === updated.id ? updated : b));
      setShowCancelModal(false);
      setSelectedBooking(null);
      setCancelReason('');
      setToast('Booking cancelled successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setCancelling(null);
    }
  };

  const formatCurrency = (amount: number) => `$${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  const formatDate = (dateStr: string) => new Date(dateStr).toLocaleDateString('en-US');

  const columns: Column<BookingResponse>[] = [
    { key: 'booking_number', header: 'Booking #' },
    { 
      key: 'travel_request', 
      header: 'Request #',
      render: (_, row) => row.travel_request.request_number
    },
    { 
      key: 'travel_request', 
      header: 'Traveler',
      render: (_, row) => row.travel_request.traveler_name
    },
    {
      key: 'booking_type',
      header: 'Type',
      render: (value) => String(value).charAt(0).toUpperCase() + String(value).slice(1)
    },
    { key: 'provider', header: 'Provider' },
    {
      key: 'status',
      header: 'Status',
      render: (value) => (
        <span className={`status-pill status-${value}`}>
          {String(value)}
        </span>
      )
    },
    {
      key: 'total_cost',
      header: 'Total Cost',
      render: (value) => formatCurrency(value as number)
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => formatDate(value as string)
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="table-actions">
          <button 
            onClick={() => navigate(`/bookings/${row.id}`)}
            className="btn btn-sm btn-secondary"
          >
            Details
          </button>
          {row.status === 'confirmed' && (
            <button 
              onClick={() => handleCancel(row)}
              disabled={cancelling === row.id}
              className="btn btn-sm btn-danger"
            >
              {cancelling === row.id ? 'Cancelling...' : 'Cancel'}
            </button>
          )}
        </div>
      )
    }
  ];

  const handleBookingTypeChange = (type: BookingType, checked: boolean) => {
    const currentTypes = filters.booking_type || [];
    let newTypes: BookingType[];
    
    if (checked) {
      newTypes = [...currentTypes, type];
    } else {
      newTypes = currentTypes.filter(t => t !== type);
    }
    
    updateFilters({ booking_type: newTypes.length > 0 ? newTypes : undefined });
  };

  return (
    <div>
      <div className="section-header">
        <h3 className="section-title">Bookings</h3>
        <div className="filters">
          <button onClick={loadBookings} className="btn btn-secondary">
            ↻ Refresh
          </button>
        </div>
      </div>

      <div className="card">
        <div className="filters">
          <div className="form-group">
            <label className="form-label">Status</label>
            <select
              value={filters.status || ''}
              onChange={(e) => updateFilters({ status: e.target.value as BookingStatus || undefined })}
              className="form-select"
            >
              <option value="">All</option>
              {BOOKING_STATUS_OPTIONS.map(status => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Traveler Email</label>
            <input
              type="email"
              value={filters.traveler_email || ''}
              onChange={(e) => updateFilters({ traveler_email: e.target.value || undefined })}
              className="form-input"
              placeholder="Enter email..."
            />
          </div>

          <div className="form-group">
            <label className="form-label">Booking Type</label>
            <div>
              {BOOKING_TYPE_OPTIONS.map(type => (
                <label key={type} style={{ display: 'block', margin: '0.25rem 0' }}>
                  <input
                    type="checkbox"
                    checked={(filters.booking_type || []).includes(type)}
                    onChange={(e) => handleBookingTypeChange(type, e.target.checked)}
                    style={{ marginRight: '0.5rem' }}
                  />
                  {type.charAt(0).toUpperCase() + type.slice(1)}
                </label>
              ))}
            </div>
          </div>
        </div>

        {error && <div className="error">Error: {error}</div>}

        <DataTable
          data={bookings}
          columns={columns}
          loading={loading}
          emptyMessage="No bookings found."
        />
      </div>

      {showCancelModal && selectedBooking && (
        <div className="modal-overlay" onClick={() => setShowCancelModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Cancel Booking</h3>
            </div>
            
            <form onSubmit={submitCancellation}>
              <p>Are you sure you want to cancel the {selectedBooking.booking_type} booking <strong>{selectedBooking.booking_number}</strong>?</p>
              
              <div className="form-group">
                <label className="form-label">Cancellation Reason *</label>
                <textarea
                  required
                  minLength={5}
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  className="form-textarea"
                  rows={4}
                  placeholder="Please provide a reason for cancelling this booking..."
                />
              </div>

              <div className="modal-actions">
                <button type="button" onClick={() => setShowCancelModal(false)} className="btn btn-secondary">
                  Cancel
                </button>
                <button type="submit" disabled={cancelling === selectedBooking.id || !cancelReason.trim()} className="btn btn-danger">
                  {cancelling === selectedBooking.id ? 'Processing...' : 'Cancel Booking'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('Error') ? 'error' : 'success'}`}>
          {toast}
        </div>
      )}
    </div>
  );
}

export default BookingsPage;