import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_shipment, get_shipment_tracking, update_shipment, create_tracking_event } from '../api-client';
import type { ShipmentResponse, ShipmentRequest, TrackingEventResponse, TrackingEventRequest } from '../types';
import { EVENT_TYPE_OPTIONS } from '../types';

export default function ShipmentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [shipment, setShipment] = useState<ShipmentResponse | null>(null);
  const [tracking, setTracking] = useState<TrackingEventResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showTrackingModal, setShowTrackingModal] = useState(false);
  const [editForm, setEditForm] = useState<ShipmentRequest | null>(null);
  const [trackingForm, setTrackingForm] = useState<TrackingEventRequest>({
    shipment_id: id || '',
    event_type: 'PICKUP',
    location: '',
    latitude: undefined,
    longitude: undefined,
    notes: ''
  });
  const [toast, setToast] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (id) {
      loadData();
    }
  }, [id]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [shipmentData, trackingData] = await Promise.all([
        get_shipment(id!),
        get_shipment_tracking(id!)
      ]);
      setShipment(shipmentData);
      setTracking(trackingData);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = () => {
    if (!shipment) return;
    setEditForm({
      origin_address: shipment.origin_address,
      destination_address: shipment.destination_address,
      pickup_date: shipment.pickup_date,
      delivery_date: shipment.delivery_date,
      weight: shipment.weight,
      volume: shipment.volume,
      carrier_id: shipment.carrier_id,
      commodity: shipment.commodity || '',
      special_instructions: shipment.special_instructions || ''
    });
    setShowEditModal(true);
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editForm || !shipment) return;
    
    setSubmitting(true);
    try {
      const updated = await update_shipment(shipment.id, editForm);
      setShipment(updated);
      setShowEditModal(false);
      setToast('Shipment updated successfully');
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddTracking = () => {
    setTrackingForm({
      shipment_id: id || '',
      event_type: 'PICKUP',
      location: '',
      latitude: undefined,
      longitude: undefined,
      notes: ''
    });
    setShowTrackingModal(true);
  };

  const handleTrackingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const created = await create_tracking_event(trackingForm);
      setTracking(prev => [created, ...prev]);
      setShowTrackingModal(false);
      setToast('Tracking event added successfully');
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const getStatusClass = (status: string) => {
    switch (status) {
      case 'PENDING': return 'status-pending';
      case 'IN_TRANSIT': return 'status-in-transit';
      case 'DELIVERED': return 'status-delivered';
      case 'CANCELLED': return 'status-cancelled';
      default: return '';
    }
  };

  const formatDateTime = (dateTime: string) => {
    return new Date(dateTime).toLocaleString();
  };

  if (loading) {
    return <div className="loading">Loading shipment details...</div>;
  }

  if (!shipment) {
    return <div className="empty-state">Shipment not found</div>;
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Shipment Details</h1>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>
            Back
          </button>
          <button className="btn btn-secondary" onClick={handleEdit}>
            Edit
          </button>
        </div>
      </div>

      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
          <h2>Shipment #{shipment.shipment_number}</h2>
          <span className={`status-pill ${getStatusClass(shipment.status)}`}>
            {shipment.status}
          </span>
        </div>

        <div className="detail-grid">
          <div className="detail-item">
            <span className="detail-label">Origin Address</span>
            <span className="detail-value">{shipment.origin_address}</span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Destination Address</span>
            <span className="detail-value">{shipment.destination_address}</span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Pickup Date</span>
            <span className="detail-value">{shipment.pickup_date}</span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Delivery Date</span>
            <span className="detail-value">{shipment.delivery_date}</span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Weight</span>
            <span className="detail-value">{shipment.weight} kg</span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Volume</span>
            <span className="detail-value">{shipment.volume} m³</span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Carrier</span>
            <span className="detail-value">{shipment.carrier_name}</span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Tracking Number</span>
            <span className="detail-value">{shipment.tracking_number}</span>
          </div>
          {shipment.commodity && (
            <div className="detail-item">
              <span className="detail-label">Commodity</span>
              <span className="detail-value">{shipment.commodity}</span>
            </div>
          )}
          {shipment.special_instructions && (
            <div className="detail-item" style={{ gridColumn: '1 / -1' }}>
              <span className="detail-label">Special Instructions</span>
              <span className="detail-value">{shipment.special_instructions}</span>
            </div>
          )}
          <div className="detail-item">
            <span className="detail-label">Created</span>
            <span className="detail-value">{formatDateTime(shipment.created_at)}</span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Updated</span>
            <span className="detail-value">{formatDateTime(shipment.updated_at)}</span>
          </div>
        </div>
      </div>

      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
          <h2>Tracking Timeline</h2>
          <button className="btn btn-primary" onClick={handleAddTracking}>
            Add Tracking Event
          </button>
        </div>

        {tracking.length === 0 ? (
          <div className="empty-state">No tracking events found</div>
        ) : (
          <div className="timeline">
            {tracking.map((event) => (
              <div key={event.id} className="timeline-item">
                <div className="timeline-content">
                  <div className="timeline-header">
                    <span className="timeline-type">{event.event_type}</span>
                    <span className="timeline-time">{formatDateTime(event.timestamp)}</span>
                  </div>
                  <div style={{ color: 'var(--gray-600)', marginBottom: '0.5rem' }}>
                    📍 {event.location}
                  </div>
                  {event.notes && (
                    <div style={{ color: 'var(--gray-600)' }}>
                      {event.notes}
                    </div>
                  )}
                  {(event.latitude || event.longitude) && (
                    <div style={{ fontSize: '0.875rem', color: 'var(--gray-500)', marginTop: '0.5rem' }}>
                      Coordinates: {event.latitude}, {event.longitude}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {showEditModal && editForm && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Edit Shipment</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Origin Address *</label>
                    <input
                      type="text"
                      className="form-input"
                      required
                      value={editForm.origin_address}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, origin_address: e.target.value } : null)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Destination Address *</label>
                    <input
                      type="text"
                      className="form-input"
                      required
                      value={editForm.destination_address}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, destination_address: e.target.value } : null)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Pickup Date *</label>
                    <input
                      type="date"
                      className="form-input"
                      required
                      value={editForm.pickup_date}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, pickup_date: e.target.value } : null)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Delivery Date *</label>
                    <input
                      type="date"
                      className="form-input"
                      required
                      value={editForm.delivery_date}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, delivery_date: e.target.value } : null)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Weight (kg) *</label>
                    <input
                      type="number"
                      step="0.1"
                      min="0.1"
                      className="form-input"
                      required
                      value={editForm.weight}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, weight: Number(e.target.value) } : null)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Volume (m³) *</label>
                    <input
                      type="number"
                      step="0.1"
                      min="0.1"
                      className="form-input"
                      required
                      value={editForm.volume}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, volume: Number(e.target.value) } : null)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Commodity</label>
                    <input
                      type="text"
                      className="form-input"
                      value={editForm.commodity || ''}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, commodity: e.target.value } : null)}
                    />
                  </div>
                  <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                    <label className="form-label">Special Instructions</label>
                    <textarea
                      className="form-textarea"
                      value={editForm.special_instructions || ''}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, special_instructions: e.target.value } : null)}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Updating...' : 'Update'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showTrackingModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Add Tracking Event</h2>
              <button className="modal-close" onClick={() => setShowTrackingModal(false)}>×</button>
            </div>
            <form onSubmit={handleTrackingSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Event Type *</label>
                    <select
                      className="form-select"
                      required
                      value={trackingForm.event_type}
                      onChange={(e) => setTrackingForm(prev => ({ ...prev, event_type: e.target.value as any }))}
                    >
                      {EVENT_TYPE_OPTIONS.map(type => (
                        <option key={type} value={type}>{type}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Location *</label>
                    <input
                      type="text"
                      className="form-input"
                      required
                      value={trackingForm.location}
                      onChange={(e) => setTrackingForm(prev => ({ ...prev, location: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Latitude</label>
                    <input
                      type="number"
                      step="any"
                      className="form-input"
                      value={trackingForm.latitude || ''}
                      onChange={(e) => setTrackingForm(prev => ({ ...prev, latitude: e.target.value ? Number(e.target.value) : undefined }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Longitude</label>
                    <input
                      type="number"
                      step="any"
                      className="form-input"
                      value={trackingForm.longitude || ''}
                      onChange={(e) => setTrackingForm(prev => ({ ...prev, longitude: e.target.value ? Number(e.target.value) : undefined }))}
                    />
                  </div>
                  <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                    <label className="form-label">Notes</label>
                    <textarea
                      className="form-textarea"
                      value={trackingForm.notes || ''}
                      onChange={(e) => setTrackingForm(prev => ({ ...prev, notes: e.target.value }))}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowTrackingModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Adding...' : 'Add Event'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('error') || toast.includes('Error') ? 'toast-error' : ''}`}>
          {toast}
        </div>
      )}
    </div>
  );
}