import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import type { BookingResponse, UpdateBookingRequest } from '../types';
import { SPECIAL_HANDLING_OPTIONS } from '../types';
import { get_booking, update_booking } from '../api-client';

export default function BookingDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [booking, setBooking] = useState<BookingResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editForm, setEditForm] = useState<UpdateBookingRequest>({});

  useEffect(() => {
    if (id) {
      loadBooking();
    }
  }, [id]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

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

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!booking) return;
    
    try {
      const updated = await update_booking(booking.id, editForm);
      setBooking(updated);
      setShowEditModal(false);
      setEditForm({});
      setToast('Booking updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const openEditModal = () => {
    if (!booking) return;
    setEditForm({
      pickup_address: booking.pickup_address,
      delivery_address: booking.delivery_address,
      pickup_date: booking.pickup_date,
      delivery_date: booking.delivery_date,
      weight_kg: booking.weight_kg,
      length_cm: booking.length_cm,
      width_cm: booking.width_cm,
      height_cm: booking.height_cm,
      special_handling: booking.special_handling || [],
      description: booking.description,
      declared_value: booking.declared_value
    });
    setShowEditModal(true);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  const formatCurrency = (amount: number) => {
    return `$${amount.toFixed(2)}`;
  };

  const getStatusClass = (status: string) => {
    switch (status) {
      case 'DRAFT': return 'status-draft';
      case 'CONFIRMED': return 'status-confirmed';
      case 'PICKED_UP': return 'status-picked-up';
      case 'IN_TRANSIT': return 'status-in-transit';
      case 'DELIVERED': return 'status-delivered';
      default: return 'status-draft';
    }
  };

  if (loading) {
    return <div className="loading">Loading booking details...</div>;
  }

  if (error) {
    return <div className="error">{error}</div>;
  }

  if (!booking) {
    return <div className="error">Booking not found</div>;
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Booking Details</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn" onClick={openEditModal}>
            ✏️ Edit
          </button>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>
            ← Back
          </button>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2 className="card-title">Booking {booking.reference_number}</h2>
            <span className={`status-pill ${getStatusClass(booking.status)}`}>
              {booking.status}
            </span>
          </div>
        </div>
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-item">
              <div className="detail-label">Customer</div>
              <div className="detail-value">{booking.customer_name}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Shipment Type</div>
              <div className="detail-value">{booking.shipment_type}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Total Amount</div>
              <div className="detail-value">{formatCurrency(booking.total_amount)}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Created</div>
              <div className="detail-value">{formatDate(booking.created_at)}</div>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem', marginTop: '2rem' }}>
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">Pickup Information</h3>
              </div>
              <div className="card-body">
                <div className="detail-item">
                  <div className="detail-label">Address</div>
                  <div className="detail-value">{booking.pickup_address}</div>
                </div>
                <div className="detail-item">
                  <div className="detail-label">Date</div>
                  <div className="detail-value">{formatDate(booking.pickup_date)}</div>
                </div>
              </div>
            </div>

            <div className="card">
              <div className="card-header">
                <h3 className="card-title">Delivery Information</h3>
              </div>
              <div className="card-body">
                <div className="detail-item">
                  <div className="detail-label">Address</div>
                  <div className="detail-value">{booking.delivery_address}</div>
                </div>
                {booking.delivery_date && (
                  <div className="detail-item">
                    <div className="detail-label">Date</div>
                    <div className="detail-value">{formatDate(booking.delivery_date)}</div>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="card" style={{ marginTop: '2rem' }}>
            <div className="card-header">
              <h3 className="card-title">Shipment Details</h3>
            </div>
            <div className="card-body">
              <div className="detail-grid">
                <div className="detail-item">
                  <div className="detail-label">Weight</div>
                  <div className="detail-value">{booking.weight_kg} kg</div>
                </div>
                {booking.length_cm && (
                  <div className="detail-item">
                    <div className="detail-label">Length</div>
                    <div className="detail-value">{booking.length_cm} cm</div>
                  </div>
                )}
                {booking.width_cm && (
                  <div className="detail-item">
                    <div className="detail-label">Width</div>
                    <div className="detail-value">{booking.width_cm} cm</div>
                  </div>
                )}
                {booking.height_cm && (
                  <div className="detail-item">
                    <div className="detail-label">Height</div>
                    <div className="detail-value">{booking.height_cm} cm</div>
                  </div>
                )}
                {booking.declared_value && (
                  <div className="detail-item">
                    <div className="detail-label">Declared Value</div>
                    <div className="detail-value">{formatCurrency(booking.declared_value)}</div>
                  </div>
                )}
              </div>
              
              {booking.special_handling && booking.special_handling.length > 0 && (
                <div className="detail-item" style={{ marginTop: '1rem' }}>
                  <div className="detail-label">Special Handling</div>
                  <div className="detail-value">
                    {booking.special_handling.map(handling => (
                      <span key={handling} className="badge">{handling}</span>
                    ))}
                  </div>
                </div>
              )}
              
              {booking.description && (
                <div className="detail-item" style={{ marginTop: '1rem' }}>
                  <div className="detail-label">Description</div>
                  <div className="detail-value">{booking.description}</div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Booking</h2>
            </div>
            <form onSubmit={handleEdit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Pickup Address</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.pickup_address || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, pickup_address: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Delivery Address</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.delivery_address || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, delivery_address: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Pickup Date</label>
                  <input
                    type="datetime-local"
                    className="form-input"
                    value={editForm.pickup_date || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, pickup_date: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Delivery Date</label>
                  <input
                    type="datetime-local"
                    className="form-input"
                    value={editForm.delivery_date || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, delivery_date: e.target.value || undefined }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Weight (kg)</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0.5"
                    className="form-input"
                    value={editForm.weight_kg || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, weight_kg: e.target.value ? Number(e.target.value) : undefined }))}
                  />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label">Length (cm)</label>
                    <input
                      type="number"
                      step="0.1"
                      min="1"
                      className="form-input"
                      value={editForm.length_cm || ''}
                      onChange={(e) => setEditForm(prev => ({ ...prev, length_cm: e.target.value ? Number(e.target.value) : undefined }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Width (cm)</label>
                    <input
                      type="number"
                      step="0.1"
                      min="1"
                      className="form-input"
                      value={editForm.width_cm || ''}
                      onChange={(e) => setEditForm(prev => ({ ...prev, width_cm: e.target.value ? Number(e.target.value) : undefined }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Height (cm)</label>
                    <input
                      type="number"
                      step="0.1"
                      min="1"
                      className="form-input"
                      value={editForm.height_cm || ''}
                      onChange={(e) => setEditForm(prev => ({ ...prev, height_cm: e.target.value ? Number(e.target.value) : undefined }))}
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Special Handling</label>
                  <div className="checkbox-group">
                    {SPECIAL_HANDLING_OPTIONS.map(option => (
                      <div key={option} className="checkbox-item">
                        <input
                          type="checkbox"
                          checked={editForm.special_handling?.includes(option) || false}
                          onChange={(e) => {
                            const current = editForm.special_handling || [];
                            if (e.target.checked) {
                              setEditForm(prev => ({ ...prev, special_handling: [...current, option] }));
                            } else {
                              setEditForm(prev => ({ ...prev, special_handling: current.filter(h => h !== option) }));
                            }
                          }}
                        />
                        <span>{option}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-input form-textarea"
                    value={editForm.description || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, description: e.target.value || undefined }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Declared Value</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    className="form-input"
                    value={editForm.declared_value || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, declared_value: e.target.value ? Number(e.target.value) : undefined }))}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn">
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
        </div>
      )}
    </div>
  );
}