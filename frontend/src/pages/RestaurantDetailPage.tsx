import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_restaurant, update_restaurant } from '../api-client';
import type { RestaurantResponse, RestaurantRequest } from '../types';
import { RESTAURANT_TIER_OPTIONS, RESTAURANT_STATUS_OPTIONS } from '../types';

export default function RestaurantDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [restaurant, setRestaurant] = useState<RestaurantResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [form, setForm] = useState<RestaurantRequest>({
    name: '',
    phone: '',
    email: '',
    address: '',
    cuisine_type: '',
    tier: 'Tier A',
    commission_rate: 0,
    status: 'pending',
  });

  const loadRestaurant = async () => {
    if (!id) return;
    try {
      setLoading(true);
      setError(null);
      const data = await get_restaurant(id);
      setRestaurant(data);
      setForm({
        name: data.name,
        phone: data.phone,
        email: data.email || '',
        address: data.address,
        cuisine_type: data.cuisine_type,
        tier: data.tier,
        commission_rate: data.commission_rate,
        status: data.status,
      });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRestaurant();
  }, [id]);

  const handleEdit = async () => {
    if (!restaurant) return;
    try {
      const updated = await update_restaurant(restaurant.id, form);
      setRestaurant(updated);
      setShowEditModal(false);
      setToast('Restaurant updated successfully');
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
    const className = status === 'active' ? 'badge-success' : status === 'pending' ? 'badge-warning' : 'badge-secondary';
    return <span className={`badge ${className}`}>{status}</span>;
  };

  const getTierBadge = (tier: string) => {
    const className = tier === 'Tier A' ? 'badge-gold' : tier === 'Tier B' ? 'badge-silver' : 'badge-bronze';
    return <span className={`badge ${className}`}>{tier}</span>;
  };

  if (loading) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Restaurant Details</h1>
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

  if (error || !restaurant) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Restaurant Details</h1>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>
            Back
          </button>
        </div>
        <div className="card">
          <div className="card-content">
            <div style={{ color: 'var(--color-error)', textAlign: 'center', padding: '2rem' }}>
              {error || 'Restaurant not found'}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">{restaurant.name}</h1>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <button className="btn btn-primary" onClick={() => setShowEditModal(true)}>
            Edit
          </button>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>
            Back
          </button>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Restaurant Information</h3>
        </div>
        <div className="card-content">
          <div className="detail-grid">
            <div className="detail-item">
              <div className="detail-label">Name</div>
              <div className="detail-value">{restaurant.name}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Phone</div>
              <div className="detail-value">{restaurant.phone}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Email</div>
              <div className="detail-value">{restaurant.email || 'Not provided'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Cuisine Type</div>
              <div className="detail-value">{restaurant.cuisine_type}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Tier</div>
              <div className="detail-value">{getTierBadge(restaurant.tier)}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Status</div>
              <div className="detail-value">{getStatusBadge(restaurant.status)}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Commission Rate</div>
              <div className="detail-value">{restaurant.commission_rate}%</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Rating</div>
              <div className="detail-value">
                <StarRating rating={restaurant.rating} />
              </div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Created At</div>
              <div className="detail-value">{new Date(restaurant.created_at).toLocaleString()}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Updated At</div>
              <div className="detail-value">{new Date(restaurant.updated_at).toLocaleString()}</div>
            </div>
          </div>
          
          <div style={{ marginTop: '1.5rem' }}>
            <div className="detail-item">
              <div className="detail-label">Address</div>
              <div className="detail-value">{restaurant.address}</div>
            </div>
          </div>
        </div>
      </div>

      {showEditModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Edit Restaurant</h3>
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
                <label className="form-label">Address *</label>
                <textarea
                  className="form-textarea"
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Cuisine Type *</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.cuisine_type}
                  onChange={(e) => setForm({ ...form, cuisine_type: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Tier *</label>
                <select
                  className="form-select"
                  value={form.tier}
                  onChange={(e) => setForm({ ...form, tier: e.target.value as RestaurantTier })}
                  required
                >
                  {RESTAURANT_TIER_OPTIONS.map(option => (
                    <option key={option} value={option}>{option}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Commission Rate *</label>
                <input
                  type="number"
                  className="form-input"
                  min="0"
                  max="100"
                  step="0.1"
                  value={form.commission_rate}
                  onChange={(e) => setForm({ ...form, commission_rate: Number(e.target.value) })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select
                  className="form-select"
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value as RestaurantStatus })}
                >
                  {RESTAURANT_STATUS_OPTIONS.map(option => (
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