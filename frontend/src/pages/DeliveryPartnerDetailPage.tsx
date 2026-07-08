import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_delivery_partner, update_delivery_partner, get_hubs } from '../api-client';
import type { DeliveryPartnerResponse, DeliveryPartnerRequest, HubResponse } from '../types';
import { PARTNER_TYPE_OPTIONS, DELIVERY_PARTNER_STATUS_OPTIONS } from '../types';

export default function DeliveryPartnerDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [partner, setPartner] = useState<DeliveryPartnerResponse | null>(null);
  const [hub, setHub] = useState<HubResponse | null>(null);
  const [hubs, setHubs] = useState<HubResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [form, setForm] = useState<DeliveryPartnerRequest>({
    name: '',
    phone: '',
    email: '',
    partner_type: 'in_house',
    hub_id: '',
    vehicle_number: '',
    status: 'active',
  });

  const loadPartner = async () => {
    if (!id) return;
    try {
      setLoading(true);
      setError(null);
      const data = await get_delivery_partner(id);
      setPartner(data);
      setForm({
        name: data.name,
        phone: data.phone,
        email: data.email || '',
        partner_type: data.partner_type,
        hub_id: data.hub_id,
        vehicle_number: data.vehicle_number || '',
        status: data.status,
      });

      // Load hub details and all hubs
      const hubsData = await get_hubs({ page_size: 100 });
      setHubs(hubsData.data);
      const foundHub = hubsData.data.find(h => h.id === data.hub_id);
      setHub(foundHub || null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPartner();
  }, [id]);

  const handleEdit = async () => {
    if (!partner) return;
    try {
      const updated = await update_delivery_partner(partner.id, form);
      setPartner(updated);
      setShowEditModal(false);
      setToast('Delivery partner updated successfully');
      // Reload to get updated hub info
      loadPartner();
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const StarRating = ({ rating }: { rating: number }) => (
    <div className="star-rating">
      {[1, 2, 3, 4, 5].map(star => (
        <span key={star} className={`star ${star <= rating ? '' : 'empty'}`}>★</span>
      ))}
      <span style={{ marginLeft: '0.25rem', fontSize: '0.875rem', color: 'var(--color-gray-600)' }}>
        {rating.toFixed(1)}
      </span>
    </div>
  );

  const getStatusBadge = (status: string) => {
    let className = 'badge-secondary';
    switch (status) {
      case 'active': className = 'badge-success'; break;
      case 'inactive': className = 'badge-secondary'; break;
      case 'busy': className = 'badge-warning'; break;
    }
    return <span className={`badge ${className}`}>{status}</span>;
  };

  const getPartnerTypeBadge = (type: string) => {
    const className = type === 'in_house' ? 'badge-info' : 'badge-purple';
    return <span className={`badge ${className}`}>{type.replace('_', ' ')}</span>;
  };

  if (loading) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Partner Details</h1>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>
            Back
          </button>
        </div>
        <div className="card">
          <div className="card-content">
            <div style={{ display: 'flex', justifyContent: 'center', padding: '2rem' }}>
              <div className="loading-spinner"></div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error || !partner) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Partner Details</h1>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>
            Back
          </button>
        </div>
        <div className="card">
          <div className="card-content">
            <div style={{ color: 'var(--color-error)', textAlign: 'center', padding: '2rem' }}>
              {error || 'Partner not found'}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">{partner.name}</h1>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <button className="btn btn-primary" onClick={() => setShowEditModal(true)}>
            Edit
          </button>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>
            Back
          </button>
        </div>
      </div>

      <div style={{ display: 'grid', gap: '1.5rem', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))' }}>
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Partner Information</h3>
          </div>
          <div className="card-content">
            <div className="detail-grid">
              <div className="detail-item">
                <div className="detail-label">Name</div>
                <div className="detail-value">{partner.name}</div>
              </div>
              <div className="detail-item">
                <div className="detail-label">Phone</div>
                <div className="detail-value">{partner.phone}</div>
              </div>
              <div className="detail-item">
                <div className="detail-label">Email</div>
                <div className="detail-value">{partner.email || 'Not provided'}</div>
              </div>
              <div className="detail-item">
                <div className="detail-label">Partner Type</div>
                <div className="detail-value">{getPartnerTypeBadge(partner.partner_type)}</div>
              </div>
              <div className="detail-item">
                <div className="detail-label">Status</div>
                <div className="detail-value">{getStatusBadge(partner.status)}</div>
              </div>
              <div className="detail-item">
                <div className="detail-label">Vehicle Number</div>
                <div className="detail-value">{partner.vehicle_number || 'Not provided'}</div>
              </div>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Performance Metrics</h3>
          </div>
          <div className="card-content">
            <div className="detail-grid">
              <div className="detail-item">
                <div className="detail-label">Rating</div>
                <div className="detail-value">
                  <StarRating rating={partner.rating} />
                </div>
              </div>
              <div className="detail-item">
                <div className="detail-label">Orders Today</div>
                <div className="detail-value" style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>
                  {partner.orders_today}
                </div>
              </div>
              <div className="detail-item">
                <div className="detail-label">Hub</div>
                <div className="detail-value">{hub ? hub.name : partner.hub_id}</div>
              </div>
              <div className="detail-item">
                <div className="detail-label">Created At</div>
                <div className="detail-value">{new Date(partner.created_at).toLocaleDateString()}</div>
              </div>
            </div>
          </div>
        </div>

        {hub && (
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Hub Details</h3>
            </div>
            <div className="card-content">
              <div className="detail-grid">
                <div className="detail-item">
                  <div className="detail-label">Hub Name</div>
                  <div className="detail-value">{hub.name}</div>
                </div>
                <div className="detail-item">
                  <div className="detail-label">City</div>
                  <div className="detail-value">{hub.city}</div>
                </div>
                <div className="detail-item">
                  <div className="detail-label">Daily Capacity</div>
                  <div className="detail-value">{hub.daily_capacity}</div>
                </div>
                <div className="detail-item">
                  <div className="detail-label">Orders Today</div>
                  <div className="detail-value">{hub.orders_today}</div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {showEditModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Edit Delivery Partner</h3>
              <button className="btn-icon" onClick={() => setShowEditModal(false)}>×</button>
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
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                Cancel
              </button>
              <button className="btn btn-primary" onClick={handleEdit}>
                Update
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast toast-success">
          <div>{toast}</div>
          <button className="btn-icon" onClick={() => setToast(null)}>×</button>
        </div>
      )}
    </div>
  );
}