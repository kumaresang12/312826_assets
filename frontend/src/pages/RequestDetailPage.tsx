import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_travel_request, update_travel_request } from '../api-client';
import type { TravelRequestResponse, TravelRequestUpdate, FlightClass } from '../types';
import { FLIGHT_CLASS_OPTIONS } from '../types';

function RequestDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [request, setRequest] = useState<TravelRequestResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editForm, setEditForm] = useState<TravelRequestUpdate>({});

  const loadRequest = async () => {
    if (!id) return;
    
    try {
      setLoading(true);
      const data = await get_travel_request(id);
      setRequest(data);
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRequest();
  }, [id]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!request) return;
    
    try {
      const updated = await update_travel_request(request.id, editForm);
      setRequest(updated);
      setShowEditModal(false);
      setEditForm({});
      setToast('Travel request updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const openEditModal = () => {
    if (!request) return;
    setEditForm({
      purpose: request.purpose,
      departure_date: request.departure_date,
      return_date: request.return_date,
      origin: request.origin,
      destination: request.destination,
      flight_class: request.flight_class,
      hotel_rating: request.hotel_rating,
      estimated_cost: request.estimated_cost,
      notes: request.notes || ''
    });
    setShowEditModal(true);
  };

  const formatCurrency = (amount: number) => `$${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  const formatDate = (dateStr: string) => new Date(dateStr).toLocaleDateString('en-US');

  const formatDateTime = (dateStr: string) => new Date(dateStr).toLocaleString('en-US');

  if (loading) {
    return <div className="loading">Loading request details...</div>;
  }

  if (error) {
    return (
      <div>
        <div className="error">Error loading request: {error}</div>
        <button onClick={() => navigate('/requests')} className="btn btn-secondary">
          ← Back to Requests
        </button>
      </div>
    );
  }

  if (!request) {
    return <div className="error">Request not found</div>;
  }

  return (
    <div>
      <div className="section-header">
        <h3 className="section-title">Request #{request.request_number}</h3>
        <div className="filters">
          <button onClick={openEditModal} className="btn btn-primary">
            Edit
          </button>
          <button onClick={() => navigate('/requests')} className="btn btn-secondary">
            ← Back
          </button>
        </div>
      </div>

      <div className="detail-grid">
        <div className="detail-section">
          <h4 className="detail-section-title">Traveler Information</h4>
          
          <div className="detail-field">
            <div className="detail-label">Name</div>
            <div className="detail-value">{request.traveler_name}</div>
          </div>

          <div className="detail-field">
            <div className="detail-label">Email</div>
            <div className="detail-value">{request.traveler_email}</div>
          </div>

          <div className="detail-field">
            <div className="detail-label">Department</div>
            <div className="detail-value">{request.department}</div>
          </div>

          <div className="detail-field">
            <div className="detail-label">Cost Center</div>
            <div className="detail-value">{request.cost_center}</div>
          </div>

          <div className="detail-field">
            <div className="detail-label">Status</div>
            <div className="detail-value">
              <span className={`status-pill status-${request.status}`}>
                {request.status}
              </span>
            </div>
          </div>
        </div>

        <div className="detail-section">
          <h4 className="detail-section-title">Travel Details</h4>
          
          <div className="detail-field">
            <div className="detail-label">Origin</div>
            <div className="detail-value">{request.origin}</div>
          </div>

          <div className="detail-field">
            <div className="detail-label">Destination</div>
            <div className="detail-value">{request.destination}</div>
          </div>

          <div className="detail-field">
            <div className="detail-label">Departure Date</div>
            <div className="detail-value">{formatDate(request.departure_date)}</div>
          </div>

          <div className="detail-field">
            <div className="detail-label">Return Date</div>
            <div className="detail-value">{formatDate(request.return_date)}</div>
          </div>

          <div className="detail-field">
            <div className="detail-label">Flight Class</div>
            <div className="detail-value">{request.flight_class}</div>
          </div>

          <div className="detail-field">
            <div className="detail-label">Hotel Rating</div>
            <div className="detail-value">{request.hotel_rating} Star</div>
          </div>
        </div>

        <div className="detail-section">
          <h4 className="detail-section-title">Purpose & Cost</h4>
          
          <div className="detail-field">
            <div className="detail-label">Purpose</div>
            <div className="detail-value">{request.purpose}</div>
          </div>

          <div className="detail-field">
            <div className="detail-label">Estimated Cost</div>
            <div className="detail-value">{formatCurrency(request.estimated_cost)}</div>
          </div>

          {request.notes && (
            <div className="detail-field">
              <div className="detail-label">Notes</div>
              <div className="detail-value">{request.notes}</div>
            </div>
          )}
        </div>

        <div className="detail-section">
          <h4 className="detail-section-title">Request Information</h4>
          
          <div className="detail-field">
            <div className="detail-label">Request Number</div>
            <div className="detail-value">{request.request_number}</div>
          </div>

          <div className="detail-field">
            <div className="detail-label">Created At</div>
            <div className="detail-value">{formatDateTime(request.created_at)}</div>
          </div>

          <div className="detail-field">
            <div className="detail-label">Last Updated</div>
            <div className="detail-value">{formatDateTime(request.updated_at)}</div>
          </div>
        </div>
      </div>

      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Travel Request</h3>
            </div>
            
            <form onSubmit={handleEdit}>
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Departure Date</label>
                  <input
                    type="date"
                    value={editForm.departure_date || ''}
                    onChange={(e) => setEditForm({...editForm, departure_date: e.target.value})}
                    className="form-input"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Return Date</label>
                  <input
                    type="date"
                    value={editForm.return_date || ''}
                    onChange={(e) => setEditForm({...editForm, return_date: e.target.value})}
                    className="form-input"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Origin</label>
                  <input
                    type="text"
                    value={editForm.origin || ''}
                    onChange={(e) => setEditForm({...editForm, origin: e.target.value})}
                    className="form-input"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Destination</label>
                  <input
                    type="text"
                    value={editForm.destination || ''}
                    onChange={(e) => setEditForm({...editForm, destination: e.target.value})}
                    className="form-input"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Flight Class</label>
                  <select
                    value={editForm.flight_class || ''}
                    onChange={(e) => setEditForm({...editForm, flight_class: e.target.value as FlightClass})}
                    className="form-select"
                  >
                    <option value="">Select...</option>
                    {FLIGHT_CLASS_OPTIONS.map(cls => (
                      <option key={cls} value={cls}>{cls}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Hotel Rating</label>
                  <select
                    value={editForm.hotel_rating || ''}
                    onChange={(e) => setEditForm({...editForm, hotel_rating: Number(e.target.value)})}
                    className="form-select"
                  >
                    <option value="">Select...</option>
                    {[1, 2, 3, 4, 5].map(rating => (
                      <option key={rating} value={rating}>{rating} Star</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Estimated Cost</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={editForm.estimated_cost || ''}
                    onChange={(e) => setEditForm({...editForm, estimated_cost: Number(e.target.value)})}
                    className="form-input"
                  />
                </div>

                <div className="form-group full-width">
                  <label className="form-label">Purpose</label>
                  <textarea
                    value={editForm.purpose || ''}
                    onChange={(e) => setEditForm({...editForm, purpose: e.target.value})}
                    className="form-textarea"
                    rows={3}
                  />
                </div>

                <div className="form-group full-width">
                  <label className="form-label">Notes</label>
                  <textarea
                    value={editForm.notes || ''}
                    onChange={(e) => setEditForm({...editForm, notes: e.target.value})}
                    className="form-textarea"
                    rows={3}
                  />
                </div>
              </div>

              <div className="modal-actions">
                <button type="button" onClick={() => setShowEditModal(false)} className="btn btn-secondary">
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update Request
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

export default RequestDetailPage;