import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { get_delivery_partners, create_delivery_partner, update_delivery_partner, get_hubs } from '../api-client';
import type { DeliveryPartnerResponse, DeliveryPartnerRequest, DeliveryPartnerListParams, HubResponse } from '../types';
import { PARTNER_TYPE_OPTIONS, DELIVERY_PARTNER_STATUS_OPTIONS } from '../types';

export default function DeliveryPartnersPage() {
  const navigate = useNavigate();
  const [partners, setPartners] = useState<DeliveryPartnerResponse[]>([]);
  const [hubs, setHubs] = useState<HubResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingPartner, setEditingPartner] = useState<DeliveryPartnerResponse | null>(null);
  const [form, setForm] = useState<DeliveryPartnerRequest>({
    name: '',
    phone: '',
    email: '',
    partner_type: 'in_house',
    hub_id: '',
    vehicle_number: '',
    status: 'active',
  });
  const [filters, setFilters] = useState<DeliveryPartnerListParams>({});

  const loadPartners = async (params: DeliveryPartnerListParams = {}) => {
    try {
      setLoading(true);
      setError(null);
      const response = await get_delivery_partners(params);
      setPartners(response.data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadHubs = async () => {
    try {
      const response = await get_hubs({ page_size: 100 });
      setHubs(response.data);
    } catch (err) {
      console.error('Failed to load hubs:', err);
    }
  };

  useEffect(() => {
    loadPartners(filters);
  }, [filters]);

  useEffect(() => {
    loadHubs();
  }, []);

  const handleCreate = async () => {
    try {
      const created = await create_delivery_partner(form);
      setPartners([...partners, created]);
      setShowCreateModal(false);
      setForm({
        name: '',
        phone: '',
        email: '',
        partner_type: 'in_house',
        hub_id: '',
        vehicle_number: '',
        status: 'active',
      });
      setToast('Delivery partner created successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleEdit = async () => {
    if (!editingPartner) return;
    try {
      const updated = await update_delivery_partner(editingPartner.id, form);
      setPartners(partners.map(p => p.id === updated.id ? updated : p));
      setEditingPartner(null);
      setToast('Delivery partner updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleQuickUpdate = async (id: string, field: keyof DeliveryPartnerRequest, value: any) => {
    const partner = partners.find(p => p.id === id);
    if (!partner) return;
    try {
      const updated = await update_delivery_partner(id, { ...partner, [field]: value });
      setPartners(partners.map(p => p.id === updated.id ? updated : p));
      setToast('Partner updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const openEditModal = (partner: DeliveryPartnerResponse) => {
    setEditingPartner(partner);
    setForm({
      name: partner.name,
      phone: partner.phone,
      email: partner.email || '',
      partner_type: partner.partner_type,
      hub_id: partner.hub_id,
      vehicle_number: partner.vehicle_number || '',
      status: partner.status,
    });
  };

  const StarRating = ({ rating }: { rating: number }) => (
    <div className="star-rating">
      {[1, 2, 3, 4, 5].map(star => (
        <span key={star} className={`star ${star <= rating ? '' : 'empty'}`}>★</span>
      ))}
      <span style={{ marginLeft: '0.25rem', fontSize: '0.75rem', color: 'var(--color-gray-600)' }}>
        {rating.toFixed(1)}
      </span>
    </div>
  );

  const StatusPill = ({ status, id }: { status: DeliveryPartnerStatus; id: string }) => {
    const [isOpen, setIsOpen] = useState(false);
    const getStatusClass = (s: string) => {
      switch (s) {
        case 'active': return 'badge-success';
        case 'inactive': return 'badge-secondary';
        case 'busy': return 'badge-warning';
        default: return 'badge-secondary';
      }
    };

    return (
      <div style={{ position: 'relative' }}>
        <span className={`badge ${getStatusClass(status)}`} onClick={() => setIsOpen(!isOpen)} style={{ cursor: 'pointer' }}>
          {status}
        </span>
        {isOpen && (
          <div style={{
            position: 'absolute',
            top: '100%',
            left: 0,
            background: 'white',
            border: '1px solid var(--color-gray-200)',
            borderRadius: 'var(--border-radius)',
            boxShadow: 'var(--shadow-md)',
            zIndex: 10,
            minWidth: '120px'
          }}>
            {DELIVERY_PARTNER_STATUS_OPTIONS.map(option => (
              <div
                key={option}
                onClick={() => {
                  handleQuickUpdate(id, 'status', option);
                  setIsOpen(false);
                }}
                style={{
                  padding: '0.5rem',
                  cursor: 'pointer',
                  borderBottom: '1px solid var(--color-gray-100)',
                  fontSize: '0.875rem'
                }}
              >
                {option}
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  const getPartnerTypeBadge = (type: string) => {
    const className = type === 'in_house' ? 'badge-info' : 'badge-purple';
    return <span className={`badge ${className}`}>{type.replace('_', ' ')}</span>;
  };

  const columns: Column<DeliveryPartnerResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'partner_type', header: 'Type', render: (value) => getPartnerTypeBadge(value as string) },
    { 
      key: 'hub_id', 
      header: 'Hub',
      render: (value) => {
        const hub = hubs.find(h => h.id === value);
        return hub ? hub.name : value as string;
      }
    },
    { key: 'rating', header: 'Rating', render: (value) => <StarRating rating={value as number} /> },
    { key: 'orders_today', header: 'Orders Today' },
    { key: 'status', header: 'Status', render: (value, row) => <StatusPill status={value as DeliveryPartnerStatus} id={row.id} /> },
    { key: 'phone', header: 'Phone' },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate(`/delivery-partners/${row.id}`)}>
            Details
          </button>
          <button className="btn-icon" onClick={() => openEditModal(row)} title="Edit">
            ✏️
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Delivery Partners</h1>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <p className="page-subtitle">Manage delivery workforce</p>
          <button className="btn-icon" onClick={() => loadPartners(filters)} title="Refresh">
            ↻
          </button>
          <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
            + Add Partner
          </button>
        </div>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input
            type="text"
            className="input"
            placeholder="Search partners..."
            value={filters.search || ''}
            onChange={(e) => setFilters({ ...filters, search: e.target.value })}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Partner Type</label>
          <select
            className="select"
            value={filters.partner_type || ''}
            onChange={(e) => setFilters({ ...filters, partner_type: e.target.value as PartnerType || undefined })}
          >
            <option value="">All Types</option>
            {PARTNER_TYPE_OPTIONS.map(option => (
              <option key={option} value={option}>{option.replace('_', ' ')}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="select"
            value={filters.status || ''}
            onChange={(e) => setFilters({ ...filters, status: e.target.value as DeliveryPartnerStatus || undefined })}
          >
            <option value="">All Status</option>
            {DELIVERY_PARTNER_STATUS_OPTIONS.map(option => (
              <option key={option} value={option}>{option}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Hub</label>
          <select
            className="select"
            value={filters.hub_id || ''}
            onChange={(e) => setFilters({ ...filters, hub_id: e.target.value || undefined })}
          >
            <option value="">All Hubs</option>
            {hubs.map(hub => (
              <option key={hub.id} value={hub.id}>{hub.name}</option>
            ))}
          </select>
        </div>
      </div>

      {error && (
        <div className="card">
          <div className="card-content">
            <div style={{ color: 'var(--color-error)', textAlign: 'center' }}>{error}</div>
          </div>
        </div>
      )}

      <DataTable
        data={partners}
        columns={columns}
        loading={loading}
        emptyMessage="No delivery partners found"
      />

      {(showCreateModal || editingPartner) && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">
                {editingPartner ? 'Edit Delivery Partner' : 'Create Delivery Partner'}
              </h3>
              <button
                className="btn-icon"
                onClick={() => {
                  setShowCreateModal(false);
                  setEditingPartner(null);
                }}
              >
                ×
              </button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name *</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Phone *</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Email</label>
                <input
                  type="email"
                  className="form-input"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Partner Type *</label>
                <select
                  className="form-select"
                  value={form.partner_type}
                  onChange={(e) => setForm({ ...form, partner_type: e.target.value as PartnerType })}
                  required
                >
                  {PARTNER_TYPE_OPTIONS.map(option => (
                    <option key={option} value={option}>{option.replace('_', ' ')}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Hub *</label>
                <select
                  className="form-select"
                  value={form.hub_id}
                  onChange={(e) => setForm({ ...form, hub_id: e.target.value })}
                  required
                >
                  <option value="">Select Hub</option>
                  {hubs.map(hub => (
                    <option key={hub.id} value={hub.id}>{hub.name}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Vehicle Number</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.vehicle_number}
                  onChange={(e) => setForm({ ...form, vehicle_number: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select
                  className="form-select"
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value as DeliveryPartnerStatus })}
                >
                  {DELIVERY_PARTNER_STATUS_OPTIONS.map(option => (
                    <option key={option} value={option}>{option}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button
                className="btn btn-secondary"
                onClick={() => {
                  setShowCreateModal(false);
                  setEditingPartner(null);
                }}
              >
                Cancel
              </button>
              <button
                className="btn btn-primary"
                onClick={editingPartner ? handleEdit : handleCreate}
              >
                {editingPartner ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">
          <div>{toast}</div>
          <button className="btn-icon" onClick={() => setToast(null)}>×</button>
        </div>
      )}
    </div>
  );
}