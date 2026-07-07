import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { get_shipments, create_shipment, update_shipment, delete_shipment, get_carriers } from '../api-client';
import type { ShipmentResponse, ShipmentRequest, ShipmentListParams, CarrierResponse } from '../types';
import { SHIPMENT_STATUS_OPTIONS, SORT_BY_SHIPMENT_OPTIONS, ORDER_OPTIONS } from '../types';

export default function ShipmentsPage() {
  const navigate = useNavigate();
  const [shipments, setShipments] = useState<ShipmentResponse[]>([]);
  const [carriers, setCarriers] = useState<CarrierResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingShipment, setEditingShipment] = useState<ShipmentResponse | null>(null);
  const [formData, setFormData] = useState<ShipmentRequest>({
    origin_address: '',
    destination_address: '',
    pickup_date: '',
    delivery_date: '',
    weight: 0,
    volume: 0,
    carrier_id: '',
    commodity: '',
    special_instructions: ''
  });
  const [filters, setFilters] = useState<ShipmentListParams>({});
  const [toast, setToast] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    loadData();
    loadCarriers();
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadData = async () => {
    try {
      setLoading(true);
      const response = await get_shipments(filters);
      setShipments(response.shipments);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadCarriers = async () => {
    try {
      const carrierList = await get_carriers();
      setCarriers(carrierList);
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const handleCreate = () => {
    setEditingShipment(null);
    setFormData({
      origin_address: '',
      destination_address: '',
      pickup_date: '',
      delivery_date: '',
      weight: 0,
      volume: 0,
      carrier_id: '',
      commodity: '',
      special_instructions: ''
    });
    setShowModal(true);
  };

  const handleEdit = (shipment: ShipmentResponse) => {
    setEditingShipment(shipment);
    setFormData({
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
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editingShipment) {
        const updated = await update_shipment(editingShipment.id, formData);
        setShipments(prev => prev.map(s => s.id === updated.id ? updated : s));
        setToast('Shipment updated successfully');
      } else {
        const created = await create_shipment(formData);
        setShipments(prev => [created, ...prev]);
        setToast('Shipment created successfully');
      }
      setShowModal(false);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this shipment?')) return;
    try {
      await delete_shipment(id);
      setShipments(prev => prev.filter(s => s.id !== id));
      setToast('Shipment deleted successfully');
    } catch (error) {
      setToast((error as Error).message);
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

  const columns: Column<ShipmentResponse>[] = [
    { key: 'shipment_number', header: 'Number' },
    { key: 'origin_address', header: 'Origin' },
    { key: 'destination_address', header: 'Destination' },
    { key: 'pickup_date', header: 'Pickup Date' },
    { key: 'delivery_date', header: 'Delivery Date' },
    { key: 'carrier_name', header: 'Carrier' },
    {
      key: 'status',
      header: 'Status',
      render: (value) => (
        <span className={`status-pill ${getStatusClass(String(value))}`}>
          {String(value)}
        </span>
      )
    },
    { key: 'weight', header: 'Weight (kg)' },
    { key: 'volume', header: 'Volume (m³)' },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="btn btn-secondary" onClick={() => navigate(`/shipments/${row.id}`)}>
            Details
          </button>
          <button className="btn btn-secondary" onClick={() => handleEdit(row)}>
            Edit
          </button>
          <button className="btn btn-danger" onClick={() => handleDelete(row.id)}>
            Delete
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Shipments</h1>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <button className="btn btn-secondary" onClick={() => loadData()}>
            Refresh
          </button>
          <button className="btn btn-primary" onClick={handleCreate}>
            Add Shipment
          </button>
        </div>
      </div>

      <div className="filters">
        <div className="form-group">
          <label className="form-label">Status</label>
          <select 
            className="form-select"
            value={filters.status || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value || undefined }))}
          >
            <option value="">All</option>
            {SHIPMENT_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Carrier</label>
          <select 
            className="form-select"
            value={filters.carrier_id || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, carrier_id: e.target.value || undefined }))}
          >
            <option value="">All Carriers</option>
            {carriers.map(carrier => (
              <option key={carrier.id} value={carrier.id}>{carrier.name}</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Search</label>
          <input
            type="text"
            className="form-input"
            placeholder="Search shipments..."
            value={filters.search || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value || undefined }))}
          />
        </div>
        <div className="form-group">
          <label className="form-label">Sort By</label>
          <select 
            className="form-select"
            value={filters.sort_by || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, sort_by: e.target.value || undefined }))}
          >
            <option value="">Default</option>
            {SORT_BY_SHIPMENT_OPTIONS.map(option => (
              <option key={option} value={option}>{option.replace('_', ' ')}</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Order</label>
          <select 
            className="form-select"
            value={filters.order || 'desc'}
            onChange={(e) => setFilters(prev => ({ ...prev, order: e.target.value as 'asc' | 'desc' }))}
          >
            {ORDER_OPTIONS.map(option => (
              <option key={option} value={option}>{option.toUpperCase()}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="card">
        {loading ? (
          <div className="loading">Loading shipments...</div>
        ) : (
          <DataTable data={shipments} columns={columns} />
        )}
      </div>

      {showModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">{editingShipment ? 'Edit Shipment' : 'Create Shipment'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Origin Address *</label>
                    <input
                      type="text"
                      className="form-input"
                      required
                      value={formData.origin_address}
                      onChange={(e) => setFormData(prev => ({ ...prev, origin_address: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Destination Address *</label>
                    <input
                      type="text"
                      className="form-input"
                      required
                      value={formData.destination_address}
                      onChange={(e) => setFormData(prev => ({ ...prev, destination_address: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Pickup Date *</label>
                    <input
                      type="date"
                      className="form-input"
                      required
                      value={formData.pickup_date}
                      onChange={(e) => setFormData(prev => ({ ...prev, pickup_date: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Delivery Date *</label>
                    <input
                      type="date"
                      className="form-input"
                      required
                      value={formData.delivery_date}
                      onChange={(e) => setFormData(prev => ({ ...prev, delivery_date: e.target.value }))}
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
                      value={formData.weight}
                      onChange={(e) => setFormData(prev => ({ ...prev, weight: Number(e.target.value) }))}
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
                      value={formData.volume}
                      onChange={(e) => setFormData(prev => ({ ...prev, volume: Number(e.target.value) }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Carrier</label>
                    <select 
                      className="form-select"
                      value={formData.carrier_id || ''}
                      onChange={(e) => setFormData(prev => ({ ...prev, carrier_id: e.target.value || undefined }))}
                    >
                      <option value="">Select Carrier</option>
                      {carriers.map(carrier => (
                        <option key={carrier.id} value={carrier.id}>{carrier.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Commodity</label>
                    <input
                      type="text"
                      className="form-input"
                      value={formData.commodity || ''}
                      onChange={(e) => setFormData(prev => ({ ...prev, commodity: e.target.value }))}
                    />
                  </div>
                  <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                    <label className="form-label">Special Instructions</label>
                    <textarea
                      className="form-textarea"
                      value={formData.special_instructions || ''}
                      onChange={(e) => setFormData(prev => ({ ...prev, special_instructions: e.target.value }))}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Saving...' : editingShipment ? 'Update' : 'Create'}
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