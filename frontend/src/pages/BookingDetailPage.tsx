import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_booking, cancel_booking } from '../api-client';
import type { BookingResponse } from '../types';

function BookingDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [booking, setBooking] = useState<BookingResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelling, setCancelling] = useState(false);

  const loadBooking = async () => {
    if (!id) return;
    
    try {
      setLoading(true);
      const data = await get_booking(id);
      setBooking(data);
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBooking();
  }, [id]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleCancel = () => {
    setCancelReason('');
    setShowCancelModal(true);
  };

  const submitCancellation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!booking || !cancelReason.trim()) return;

    setCancelling(true);
    try {
      const updated = await cancel_booking(booking.id, { reason: cancelReason });
      setBooking(updated);
      setShowCancelModal(false);
      setCancelReason('');
      setToast('Booking cancelled successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setCancelling(false);
    }
  };

  const formatCurrency = (amount: number) => `$${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  const formatDate = (dateStr: string) => new Date(dateStr).toLocaleDateString('en-US');

  const formatDateTime = (dateStr: string) => new Date(dateStr).toLocaleString('en-US');

  if (loading) {
    return <div className="loading">Loading booking details...</div>;
  }

  if (error) {
    return (
      <div>
        <div className="error">Error loading booking: {error}</div>
        <button onClick={() => navigate('/bookings')} className="btn btn-secondary">
          ← Back to Bookings
        </button>
      </div>
    );
  }

  if (!booking) {
    return <div className="error">Booking not found</div>;
  }

  return (
    <div>
      <div className="section-header">
        <h3 className="section-title">Booking #{booking.booking_number}</h3>
        <div className="filters">
          {booking.status === 'confirmed' && (
            <button onClick={handleCancel} className="btn btn-danger">
              Cancel
            </button>
          )}
          <button onClick={() => navigate('/bookings')} className="btn btn-secondary">
            ← Back
          </button>
        </div>
      </div>

      <div className="detail-grid">
        <div className="detail-section">
          <h4 className="detail-section-title">Booking Information</h4>
          
          <div className="detail-field">
            <div className="detail-label">Booking Number</div>
            <div className="detail-value">{booking.booking_number}</div>
          </div>

          <div className="detail-field">
            <div className="detail-label">Type</div>
            <div className="detail-value">{booking.booking_type.charAt(0).toUpperCase() + booking.booking_type.slice(1)}</div>
          </div>

          <div className="detail-field">
            <div className="detail-label">Status</div>
            <div className="detail-value">
              <span className={`status-pill status-${booking.status}`}>
                {booking.status}
              </span>
            </div>
          </div>

          <div className="detail-field">
            <div className="detail-label">Provider</div>
            <div className="detail-value">{booking.provider}</div>
          </div>

          <div className="detail-field">
            <div className="detail-label">Confirmation Code</div>
            <div className="detail-value">{booking.confirmation_code}</div>
          </div>

          <div className="detail-field">
            <div className="detail-label">Total Cost</div>
            <div className="detail-value">{formatCurrency(booking.total_cost)}</div>
          </div>

          {booking.cancelled_reason && (
            <div className="detail-field">
              <div className="detail-label">Cancellation Reason</div>
              <div className="detail-value">{booking.cancelled_reason}</div>
            </div>
          )}
        </div>

        <div className="detail-section">
          <h4 className="detail-section-title">Travel Request</h4>
          
          <div className="detail-field">
            <div className="detail-label">Request Number</div>
            <div className="detail-value">{booking.travel_request.request_number}</div>
          </div>

          <div className="detail-field">
            <div className="detail-label">Traveler</div>
            <div className="detail-value">{booking.travel_request.traveler_name}</div>
          </div>

          <div className="detail-field">
            <div className="detail-label">Email</div>
            <div className="detail-value">{booking.travel_request.traveler_email}</div>
          </div>

          <div className="detail-field">
            <div className="detail-label">Department</div>
            <div className="detail-value">{booking.travel_request.department}</div>
          </div>

          <div className="detail-field">
            <div className="detail-label">Origin</div>
            <div className="detail-value">{booking.travel_request.origin}</div>
          </div>

          <div className="detail-field">
            <div className="detail-label">Destination</div>
            <div className="detail-value">{booking.travel_request.destination}</div>
          </div>

          <div className="detail-field">
            <div className="detail-label">Departure Date</div>
            <div className="detail-value">{formatDate(booking.travel_request.departure_date)}</div>
          </div>

          <div className="detail-field">
            <div className="detail-label">Return Date</div>
            <div className="detail-value">{formatDate(booking.travel_request.return_date)}</div>
          </div>
        </div>

        <div className="detail-section">
          <h4 className="detail-section-title">Booking Details</h4>
          
          {booking.booking_details && Object.keys(booking.booking_details).length > 0 ? (
            Object.entries(booking.booking_details).map(([key, value]) => (
              <div key={key} className="detail-field">
                <div className="detail-label">{key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}</div>
                <div className="detail-value">{String(value)}</div>
              </div>
            ))
          ) : (
            <div className="detail-value">No additional details available</div>
          )}
        </div>

        <div className="detail-section">
          <h4 className="detail-section-title">Timeline</h4>
          
          <div className="detail-field">
            <div className="detail-label">Created At</div>
            <div className="detail-value">{formatDateTime(booking.created_at)}</div>
          </div>

          <div className="detail-field">
            <div className="detail-label">Last Updated</div>
            <div className="detail-value">{formatDateTime(booking.updated_at)}</div>
          </div>
        </div>
      </div>

      {showCancelModal && (
        <div className="modal-overlay" onClick={() => setShowCancelModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Cancel Booking</h3>
            </div>
            
            <form onSubmit={submitCancellation}>
              <p>Are you sure you want to cancel the {booking.booking_type} booking <strong>{booking.booking_number}</strong>?</p>
              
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
                <button type="submit" disabled={cancelling || !cancelReason.trim()} className="btn btn-danger">
                  {cancelling ? 'Processing...' : 'Cancel Booking'}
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

export default BookingDetailPage;