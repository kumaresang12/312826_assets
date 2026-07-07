import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_carrier, update_carrier, get_shipments } from '../api-client';
import type { CarrierResponse, CarrierRequest, ShipmentResponse } from '../types';
import { EQUIPMENT_TYPE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function CarrierDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [carrier, setCarrier] = useState<CarrierResponse | null>(null);
  const [shipments, setShipments] = useState<ShipmentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editForm, setEditForm] = useState<CarrierRequest | null>(null);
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
      const [carrierData, shipmentsData] = await Promise.all([
        get_carrier(id!),
        get_shipments({ carrier_id: id })
      ]);
      setCarrier(carrierData);
      setShipments(shipmentsData.shipments);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = () => {
    if (!carrier) return;
    setEditForm({
      name: carrier.name,
      contact_email: carrier.contact_email,
      contact_phone: carrier.contact_phone,
      address: carrier.address || '',
      equipment_types: carrier.equipment_types as any,
      service_areas: carrier.service_areas || [],
      notes: carrier.notes || ''
    });
    setShowEditModal(true);
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editForm || !carrier) return;
    
    setSubmitting(true);
    try {
      const updated = await update_carrier(carrier.id, editForm);
      setCarrier(updated);
      setShowEditModal(false);
      setToast('Carrier updated successfully');
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleEquipmentTypeChange = (type: string, checked: boolean) => {
    setEditForm(prev => prev ? ({
      ...prev,
      equipment_types: checked
        ? [...(prev.equipment_types || []), type as any]
        : (prev.equipment_types || []).filter(t => t !== type)
    }) : null);
  };

  const getStatusClass = (status: string) => {
    switch (status) {
      case 'ACTIVE': return 'status-active';
      case 'INACTIVE': return 'status-inactive';
      default: return '';
    }
  };

  const getEquipmentBadgeClass = (type: string) => {
    switch (type) {
      case 'DRY_VAN': return 'equipment-dry-van';
      case 'REFRIGERATED': return 'equipment-refrigerated';
      case 'FLATBED': return 'equipment-flatbed';
      case 'TANKER': return 'equipment-tanker';
      default: return 'equipment-dry-van';
    }
  };

  const renderRating = (rating: number) => {
    const stars = [];
    for (let i = 1; i <= 5; i++) {
      stars.push(
        <span key={i} className={`star ${i <= rating ? 'star-filled' : ''}`}>
          ★
        </span>
      );
    }
    return <div className="rating-stars">{stars}</div>;
  };

  const formatDateTime = (dateTime: string) => {
    return new Date(dateTime).toLocaleString();
  };

  const shipmentColumns: Column<ShipmentResponse>[] = [
    { key: 'shipment_number', header: 'Number' },
    { key: 'origin_address', header: 'Origin' },
    { key: 'destination_address', header: 'Destination' },
    { key: 'pickup_date', header: 'Pickup Date' },
    { key: 'delivery_date', header: 'Delivery Date' },
    {
      key: 'status',
      header: 'Status',
      render: (value) => {
        const statusClass = (() => {
          switch (String(value)) {
            case 'PENDING': return 'status-pending';
            case 'IN_TRANSIT': return 'status-in-transit';
            case 'DELIVERED': return 'status-delivered';
            case 'CANCELLED': return 'status-cancelled';
            default: return '';
          }
        })();
        return (
          <span className={`status-pill ${statusClass}`}>
            {String(value)}
          </span>
        );
      }
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <button className="btn btn-secondary" onClick={() => navigate(`/shipments/${row.id}`)}>
          View Details
        </button>
      )
    }
  ];

  if (loading) {
    return <div className="loading">Loading carrier details...</div>;
  }

  if (!carrier) {
    return <div className="empty-state">Carrier not found</div>;
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Carrier Details</h1>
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
          <h2>{carrier.name}</h2>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <span className={`status-pill ${getStatusClass(carrier.status)}`}>
              {carrier.status}
            </span>
            {renderRating(carrier.rating)}
          </div>
        </div>

        <div className="detail-grid">
          <div className="detail-item">
            <span className="detail-label">Contact Email</span>
            <span className="detail-value">{carrier.contact_email}</span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Contact Phone</span>
            <span className="detail-value">{carrier.contact_phone}</span>
          </div>
          {carrier.address && (
            <div className="detail-item">
              <span className="detail-label">Address</span>
              <span className="detail-value">{carrier.address}</span>
            </div>
          )}
          <div className="detail-item">
            <span className="detail-label">Total Shipments</span>
            <span className="detail-value">{carrier.total_shipments}</span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Rating</span>
            <span className="detail-value">{carrier.rating}/5</span>
          </div>
          <div className="detail-item" style={{ gridColumn: '1 / -1' }}>
            <span className="detail-label">Equipment Types</span>
            <div className="equipment-badges">
              {carrier.equipment_types.map(type => (
                <span key={type} className={`equipment-badge ${getEquipmentBadgeClass(type)}`}>
                  {type.replace('_', ' ')}
                </span>
              ))}
            </div>
          </div>
          {carrier.service_areas.length > 0 && (
            <div className="detail-item" style={{ gridColumn: '1 / -1' }}>
              <span className="detail-label">Service Areas</span>
              <span className="detail-value">{carrier.service_areas.join(', ')}</span>
            </div>
          )}
          {carrier.notes && (
            <div className="detail-item" style={{ gridColumn: '1 / -1' }}>
              <span className="detail-label">Notes</span>
              <span className="detail-value">{carrier.notes}</span>
            </div>
          )}
          <div className="detail-item">
            <span className="detail-label">Created</span>
            <span className="detail-value">{formatDateTime(carrier.created_at)}</span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Updated</span>
            <span className="detail-value">{formatDateTime(carrier.updated_at)}</span>
          </div>
        </div>
      </div>

      <div className="card">
        <h2 style={{ marginBottom: '1.5rem' }}>Shipment History ({shipments.length})</h2>
        {shipments.length === 0 ? (
          <div className="empty-state">No shipments found for this carrier</div>
        ) : (
          <DataTable data={shipments} columns={shipmentColumns} />
        )}
      </div>

      {showEditModal && editForm && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Edit Carrier</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Name *</label>
                    <input
                      type="text"
                      className="form-input"
                      required
                      value={editForm.name}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, name: e.target.value } : null)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Contact Email *</label>
                    <input
                      type="email"
                      className="form-input"
                      required
                      value={editForm.contact_email}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, contact_email: e.target.value } : null)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Contact Phone *</label>
                    <input
                      type="tel"
                      className="form-input"
                      required
                      value={editForm.contact_phone}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, contact_phone: e.target.value } : null)}
                    />
                  </div>
                  <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                    <label className="form-label">Address</label>
                    <input
                      type="text"
                      className="form-input"
                      value={editForm.address || ''}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, address: e.target.value } : null)}
                    />
                  </div>
                  <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                    <label className="form-label">Equipment Types</label>
                    <div className="checkbox-group">
                      {EQUIPMENT_TYPE_OPTIONS.map(type => (
                        <div key={type} className="checkbox-item">
                          <input
                            type="checkbox"
                            className="checkbox"
                            checked={(editForm.equipment_types || []).includes(type)}
                            onChange={(e) => handleEquipmentTypeChange(type, e.target.checked)}
                          />
                          <label>{type.replace('_', ' ')}</label>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                    <label className="form-label">Service Areas</label>
                    <textarea
                      className="form-textarea"
                      placeholder="Enter service areas, one per line"
                      value={(editForm.service_areas || []).join('\n')}
                      onChange={(e) => setEditForm(prev => prev ? { 
                        ...prev, 
                        service_areas: e.target.value.split('\n').filter(area => area.trim()) 
                      } : null)}
                    />
                  </div>
                  <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                    <label className="form-label">Notes</label>
                    <textarea
                      className="form-textarea"
                      value={editForm.notes || ''}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, notes: e.target.value } : null)}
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

      {toast && (
        <div className={`toast ${toast.includes('error') || toast.includes('Error') ? 'toast-error' : ''}`}>
          {toast}
        </div>
      )}
    </div>
  );
}