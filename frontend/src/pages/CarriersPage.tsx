import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { get_carriers, create_carrier, update_carrier, delete_carrier } from '../api-client';
import type { CarrierResponse, CarrierRequest, CarrierListParams } from '../types';
import { CARRIER_STATUS_OPTIONS, EQUIPMENT_TYPE_OPTIONS, SORT_BY_CARRIER_OPTIONS, ORDER_OPTIONS } from '../types';

export default function CarriersPage() {
  const navigate = useNavigate();
  const [carriers, setCarriers] = useState<CarrierResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingCarrier, setEditingCarrier] = useState<CarrierResponse | null>(null);
  const [formData, setFormData] = useState<CarrierRequest>({
    name: '',
    contact_email: '',
    contact_phone: '',
    address: '',
    equipment_types: [],
    service_areas: [],
    notes: ''
  });
  const [filters, setFilters] = useState<CarrierListParams>({});
  const [toast, setToast] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    loadData();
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
      const carrierList = await get_carriers(filters);
      setCarriers(carrierList);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = () => {
    setEditingCarrier(null);
    setFormData({
      name: '',
      contact_email: '',
      contact_phone: '',
      address: '',
      equipment_types: [],
      service_areas: [],
      notes: ''
    });
    setShowModal(true);
  };

  const handleEdit = (carrier: CarrierResponse) => {
    setEditingCarrier(carrier);
    setFormData({
      name: carrier.name,
      contact_email: carrier.contact_email,
      contact_phone: carrier.contact_phone,
      address: carrier.address || '',
      equipment_types: carrier.equipment_types as any,
      service_areas: carrier.service_areas || [],
      notes: carrier.notes || ''
    });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editingCarrier) {
        const updated = await update_carrier(editingCarrier.id, formData);
        setCarriers(prev => prev.map(c => c.id === updated.id ? updated : c));
        setToast('Carrier updated successfully');
      } else {
        const created = await create_carrier(formData);
        setCarriers(prev => [created, ...prev]);
        setToast('Carrier created successfully');
      }
      setShowModal(false);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this carrier?')) return;
    try {
      await delete_carrier(id);
      setCarriers(prev => prev.filter(c => c.id !== id));
      setToast('Carrier deleted successfully');
    } catch (error) {
      setToast((error as Error).message);
    }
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

  const handleEquipmentTypeChange = (type: string, checked: boolean) => {
    setFormData(prev => ({
      ...prev,
      equipment_types: checked
        ? [...(prev.equipment_types || []), type as any]
        : (prev.equipment_types || []).filter(t => t !== type)
    }));
  };

  const columns: Column<CarrierResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'contact_email', header: 'Email' },
    { key: 'contact_phone', header: 'Phone' },
    {
      key: 'equipment_types',
      header: 'Equipment Types',
      render: (value) => (
        <div className="equipment-badges">
          {(value as string[]).map(type => (
            <span key={type} className={`equipment-badge ${getEquipmentBadgeClass(type)}`}>
              {type.replace('_', ' ')}
            </span>
          ))}
        </div>
      )
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => (
        <span className={`status-pill ${getStatusClass(String(value))}`}>
          {String(value)}
        </span>
      )
    },
    {
      key: 'rating',
      header: 'Rating',
      render: (value) => renderRating(Number(value))
    },
    { key: 'total_shipments', header: 'Total Shipments' },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="btn btn-secondary" onClick={() => navigate(`/carriers/${row.id}`)}>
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
        <h1 className="page-title">Carriers</h1>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <button className="btn btn-secondary" onClick={() => loadData()}>
            Refresh
          </button>
          <button className="btn btn-primary" onClick={handleCreate}>
            Add Carrier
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
            {CARRIER_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Search</label>
          <input
            type="text"
            className="form-input"
            placeholder="Search carriers..."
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
            {SORT_BY_CARRIER_OPTIONS.map(option => (
              <option key={option} value={option}>{option.replace('_', ' ')}</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Order</label>
          <select 
            className="form-select"
            value={filters.order || 'asc'}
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
          <div className="loading">Loading carriers...</div>
        ) : (
          <DataTable data={carriers} columns={columns} />
        )}
      </div>

      {showModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">{editingCarrier ? 'Edit Carrier' : 'Create Carrier'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Name *</label>
                    <input
                      type="text"
                      className="form-input"
                      required
                      value={formData.name}
                      onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Contact Email *</label>
                    <input
                      type="email"
                      className="form-input"
                      required
                      value={formData.contact_email}
                      onChange={(e) => setFormData(prev => ({ ...prev, contact_email: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Contact Phone *</label>
                    <input
                      type="tel"
                      className="form-input"
                      required
                      value={formData.contact_phone}
                      onChange={(e) => setFormData(prev => ({ ...prev, contact_phone: e.target.value }))}
                    />
                  </div>
                  <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                    <label className="form-label">Address</label>
                    <input
                      type="text"
                      className="form-input"
                      value={formData.address || ''}
                      onChange={(e) => setFormData(prev => ({ ...prev, address: e.target.value }))}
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
                            checked={(formData.equipment_types || []).includes(type)}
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
                      value={(formData.service_areas || []).join('\n')}
                      onChange={(e) => setFormData(prev => ({ 
                        ...prev, 
                        service_areas: e.target.value.split('\n').filter(area => area.trim()) 
                      }))}
                    />
                  </div>
                  <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                    <label className="form-label">Notes</label>
                    <textarea
                      className="form-textarea"
                      value={formData.notes || ''}
                      onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Saving...' : editingCarrier ? 'Update' : 'Create'}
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