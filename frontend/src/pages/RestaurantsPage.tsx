import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { get_restaurants, create_restaurant, update_restaurant, delete_restaurant } from '../api-client';
import type { RestaurantResponse, RestaurantRequest, RestaurantListParams } from '../types';
import { RESTAURANT_TIER_OPTIONS, RESTAURANT_STATUS_OPTIONS } from '../types';

export default function RestaurantsPage() {
  const navigate = useNavigate();
  const [restaurants, setRestaurants] = useState<RestaurantResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingRestaurant, setEditingRestaurant] = useState<RestaurantResponse | null>(null);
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
  const [filters, setFilters] = useState<RestaurantListParams>({});

  const loadRestaurants = async (params: RestaurantListParams = {}) => {
    try {
      setLoading(true);
      setError(null);
      const response = await get_restaurants(params);
      setRestaurants(response.data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRestaurants(filters);
  }, [filters]);

  const handleCreate = async () => {
    try {
      const created = await create_restaurant(form);
      setRestaurants([...restaurants, created]);
      setShowCreateModal(false);
      setForm({
        name: '',
        phone: '',
        email: '',
        address: '',
        cuisine_type: '',
        tier: 'Tier A',
        commission_rate: 0,
        status: 'pending',
      });
      setToast('Restaurant created successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleEdit = async () => {
    if (!editingRestaurant) return;
    try {
      const updated = await update_restaurant(editingRestaurant.id, form);
      setRestaurants(restaurants.map(r => r.id === updated.id ? updated : r));
      setEditingRestaurant(null);
      setToast('Restaurant updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this restaurant?')) return;
    try {
      await delete_restaurant(id);
      setRestaurants(restaurants.filter(r => r.id !== id));
      setToast('Restaurant deleted successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleQuickUpdate = async (id: string, field: keyof RestaurantRequest, value: any) => {
    const restaurant = restaurants.find(r => r.id === id);
    if (!restaurant) return;
    try {
      const updated = await update_restaurant(id, { ...restaurant, [field]: value });
      setRestaurants(restaurants.map(r => r.id === updated.id ? updated : r));
      setToast('Restaurant updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const openEditModal = (restaurant: RestaurantResponse) => {
    setEditingRestaurant(restaurant);
    setForm({
      name: restaurant.name,
      phone: restaurant.phone,
      email: restaurant.email || '',
      address: restaurant.address,
      cuisine_type: restaurant.cuisine_type,
      tier: restaurant.tier,
      commission_rate: restaurant.commission_rate,
      status: restaurant.status,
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

  const StatusPill = ({ status, id }: { status: RestaurantStatus; id: string }) => {
    const [isOpen, setIsOpen] = useState(false);
    const getStatusClass = (s: string) => {
      switch (s) {
        case 'active': return 'badge-success';
        case 'inactive': return 'badge-secondary';
        case 'pending': return 'badge-warning';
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
            {RESTAURANT_STATUS_OPTIONS.map(option => (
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

  const TierPill = ({ tier, id }: { tier: RestaurantTier; id: string }) => {
    const [isOpen, setIsOpen] = useState(false);
    const getTierClass = (t: string) => {
      switch (t) {
        case 'Tier A': return 'badge-gold';
        case 'Tier B': return 'badge-silver';
        case 'Tier C': return 'badge-bronze';
        default: return 'badge-secondary';
      }
    };

    return (
      <div style={{ position: 'relative' }}>
        <span className={`badge ${getTierClass(tier)}`} onClick={() => setIsOpen(!isOpen)} style={{ cursor: 'pointer' }}>
          {tier}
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
            minWidth: '100px'
          }}>
            {RESTAURANT_TIER_OPTIONS.map(option => (
              <div
                key={option}
                onClick={() => {
                  handleQuickUpdate(id, 'tier', option);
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

  const columns: Column<RestaurantResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'cuisine_type', header: 'Cuisine' },
    { key: 'tier', header: 'Tier', render: (value, row) => <TierPill tier={value as RestaurantTier} id={row.id} /> },
    { key: 'rating', header: 'Rating', render: (value) => <StarRating rating={value as number} /> },
    { key: 'commission_rate', header: 'Commission', render: (value) => `${value}%` },
    { key: 'status', header: 'Status', render: (value, row) => <StatusPill status={value as RestaurantStatus} id={row.id} /> },
    { key: 'phone', header: 'Phone' },
    { key: 'created_at', header: 'Created', render: (value) => new Date(value as string).toLocaleDateString() },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate(`/restaurants/${row.id}`)}>
            Details
          </button>
          <button className="btn-icon" onClick={() => openEditModal(row)} title="Edit">
            ✏️
          </button>
          <button className="btn-icon" onClick={() => handleDelete(row.id)} title="Delete">
            🗑️
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Restaurants</h1>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <p className="page-subtitle">Manage restaurant partners</p>
          <button className="btn-icon" onClick={() => loadRestaurants(filters)} title="Refresh">
            ↻
          </button>
          <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
            + Add Restaurant
          </button>
        </div>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input
            type="text"
            className="input"
            placeholder="Search restaurants..."
            value={filters.search || ''}
            onChange={(e) => setFilters({ ...filters, search: e.target.value })}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Cuisine</label>
          <input
            type="text"
            className="input"
            placeholder="Cuisine type..."
            value={filters.cuisine || ''}
            onChange={(e) => setFilters({ ...filters, cuisine: e.target.value })}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Tier</label>
          <select
            className="select"
            value={filters.tier || ''}
            onChange={(e) => setFilters({ ...filters, tier: e.target.value as RestaurantTier || undefined })}
          >
            <option value="">All Tiers</option>
            {RESTAURANT_TIER_OPTIONS.map(option => (
              <option key={option} value={option}>{option}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="select"
            value={filters.status || ''}
            onChange={(e) => setFilters({ ...filters, status: e.target.value as RestaurantStatus || undefined })}
          >
            <option value="">All Status</option>
            {RESTAURANT_STATUS_OPTIONS.map(option => (
              <option key={option} value={option}>{option}</option>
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
        data={restaurants}
        columns={columns}
        loading={loading}
        emptyMessage="No restaurants found"
      />

      {(showCreateModal || editingRestaurant) && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">
                {editingRestaurant ? 'Edit Restaurant' : 'Create Restaurant'}
              </h3>
              <button
                className="btn-icon"
                onClick={() => {
                  setShowCreateModal(false);
                  setEditingRestaurant(null);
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
              <button
                className="btn btn-secondary"
                onClick={() => {
                  setShowCreateModal(false);
                  setEditingRestaurant(null);
                }}
              >
                Cancel
              </button>
              <button
                className="btn btn-primary"
                onClick={editingRestaurant ? handleEdit : handleCreate}
              >
                {editingRestaurant ? 'Update' : 'Create'}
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