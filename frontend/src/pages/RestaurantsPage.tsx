import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { get_restaurants, create_restaurant, update_restaurant, delete_restaurant } from '../api-client';
import { RestaurantResponse, RestaurantsListParams, RestaurantRequest, CUISINE_TYPE_OPTIONS } from '../types';

function RestaurantsPage() {
  const [restaurants, setRestaurants] = useState<RestaurantResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<RestaurantsListParams>({});
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingRestaurant, setEditingRestaurant] = useState<RestaurantResponse | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [toggleStates, setToggleStates] = useState<Record<string, boolean>>({});
  const navigate = useNavigate();

  const [createForm, setCreateForm] = useState<RestaurantRequest>({
    name: '',
    address: '',
    city: '',
    cuisine_type: 'north_indian',
    phone: '',
    owner_name: '',
    description: '',
    opening_hours: '',
    delivery_fee: 0,
    min_order_amount: 0,
    estimated_delivery_time: 30
  });

  const [editForm, setEditForm] = useState<RestaurantRequest | null>(null);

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
      const response = await get_restaurants(filters);
      setRestaurants(response.items);
      const states: Record<string, boolean> = {};
      response.items.forEach(item => {
        states[item.id] = item.is_active;
      });
      setToggleStates(states);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      const newRestaurant = await create_restaurant(createForm);
      setRestaurants(prev => [...prev, newRestaurant]);
      setToggleStates(prev => ({ ...prev, [newRestaurant.id]: newRestaurant.is_active }));
      setShowCreateModal(false);
      setCreateForm({
        name: '',
        address: '',
        city: '',
        cuisine_type: 'north_indian',
        phone: '',
        owner_name: '',
        description: '',
        opening_hours: '',
        delivery_fee: 0,
        min_order_amount: 0,
        estimated_delivery_time: 30
      });
      setToast('Restaurant created successfully');
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRestaurant || !editForm) return;
    try {
      setSubmitting(true);
      const updated = await update_restaurant(editingRestaurant.id, editForm);
      setRestaurants(prev => prev.map(r => r.id === updated.id ? updated : r));
      setToggleStates(prev => ({ ...prev, [updated.id]: updated.is_active }));
      setShowEditModal(false);
      setEditingRestaurant(null);
      setEditForm(null);
      setToast('Restaurant updated successfully');
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this restaurant?')) return;
    try {
      await delete_restaurant(id);
      setRestaurants(prev => prev.filter(r => r.id !== id));
      const { [id]: removed, ...rest } = toggleStates;
      setToggleStates(rest);
      setToast('Restaurant deleted successfully');
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const handleToggle = async (restaurant: RestaurantResponse) => {
    try {
      const newActiveState = !toggleStates[restaurant.id];
      const updateData: RestaurantRequest = {
        name: restaurant.name,
        address: restaurant.address,
        city: restaurant.city,
        cuisine_type: restaurant.cuisine_type,
        phone: restaurant.phone,
        owner_name: restaurant.owner_name,
        description: restaurant.description || '',
        opening_hours: restaurant.opening_hours || '',
        delivery_fee: restaurant.delivery_fee || 0,
        min_order_amount: restaurant.min_order_amount || 0,
        estimated_delivery_time: restaurant.estimated_delivery_time || 30
      };
      const updated = await update_restaurant(restaurant.id, updateData);
      setRestaurants(prev => prev.map(r => r.id === updated.id ? updated : r));
      setToggleStates(prev => ({ ...prev, [restaurant.id]: newActiveState }));
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const openEditModal = (restaurant: RestaurantResponse) => {
    setEditingRestaurant(restaurant);
    setEditForm({
      name: restaurant.name,
      address: restaurant.address,
      city: restaurant.city,
      cuisine_type: restaurant.cuisine_type,
      phone: restaurant.phone,
      owner_name: restaurant.owner_name,
      description: restaurant.description || '',
      opening_hours: restaurant.opening_hours || '',
      delivery_fee: restaurant.delivery_fee || 0,
      min_order_amount: restaurant.min_order_amount || 0,
      estimated_delivery_time: restaurant.estimated_delivery_time || 30
    });
    setShowEditModal(true);
  };

  const columns: Column<RestaurantResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'city', header: 'City' },
    {
      key: 'cuisine_type',
      header: 'Cuisine',
      render: (value) => (
        <span className="status-pill" style={{ background: 'var(--primary-light)', color: 'var(--primary-dark)' }}>
          {String(value).replace('_', ' ')}
        </span>
      )
    },
    {
      key: 'rating',
      header: 'Rating',
      render: (value) => value ? `${Number(value).toFixed(1)} ⭐` : 'N/A'
    },
    { key: 'total_orders', header: 'Orders' },
    {
      key: 'is_active',
      header: 'Status',
      render: (_, row) => (
        <label className="toggle-switch">
          <input
            type="checkbox"
            checked={toggleStates[row.id] || false}
            onChange={() => handleToggle(row)}
          />
          <span className="toggle-slider"></span>
        </label>
      )
    },
    { key: 'phone', header: 'Phone' },
    {
      key: 'estimated_delivery_time',
      header: 'Delivery Time',
      render: (value) => value ? `${value} min` : 'N/A'
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions-cell">
          <button className="btn btn-sm btn-secondary" onClick={() => openEditModal(row)}>
            ✏️
          </button>
          <button className="btn btn-sm btn-danger" onClick={() => handleDelete(row.id)}>
            🗑️
          </button>
          <button className="btn btn-sm btn-primary" onClick={() => navigate(`/restaurants/${row.id}`)}>
            Details
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Restaurants</h1>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <button className="btn btn-secondary" onClick={() => loadData()}>
            🔄 Refresh
          </button>
          <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
            + Add Restaurant
          </button>
        </div>
      </div>

      <div className="filters-section">
        <div className="filters-grid">
          <div className="form-group">
            <label className="form-label">City</label>
            <input
              type="text"
              className="form-input"
              value={filters.city || ''}
              onChange={(e) => setFilters(prev => ({ ...prev, city: e.target.value }))}
              placeholder="Filter by city"
            />
          </div>
          <div className="form-group">
            <label className="form-label">Cuisine Type</label>
            <select
              className="form-select"
              value={filters.cuisine || ''}
              onChange={(e) => setFilters(prev => ({ ...prev, cuisine: e.target.value }))}
            >
              <option value="">All cuisines</option>
              {CUISINE_TYPE_OPTIONS.map(type => (
                <option key={type} value={type}>{type.replace('_', ' ')}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Search</label>
            <input
              type="text"
              className="form-input"
              value={filters.search || ''}
              onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
              placeholder="Search restaurants"
            />
          </div>
          <div className="form-group">
            <label className="form-label">Min Rating</label>
            <input
              type="number"
              className="form-input"
              min="0"
              max="5"
              step="0.1"
              value={filters.rating_min || ''}
              onChange={(e) => setFilters(prev => ({ ...prev, rating_min: Number(e.target.value) }))}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Max Delivery Time</label>
            <input
              type="number"
              className="form-input"
              min="15"
              value={filters.delivery_time_max || ''}
              onChange={(e) => setFilters(prev => ({ ...prev, delivery_time_max: Number(e.target.value) }))}
              placeholder="Minutes"
            />
          </div>
        </div>
      </div>

      <DataTable data={restaurants} columns={columns} loading={loading} emptyMessage="No restaurants found" />

      {showCreateModal && (
        <div className="modal-overlay">
          <div className="modal">
            <form onSubmit={handleCreate}>
              <div className="modal-header">
                <h3 className="modal-title">Add New Restaurant</h3>
                <button type="button" className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
              </div>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Name *</label>
                    <input
                      type="text"
                      className="form-input"
                      required
                      value={createForm.name}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, name: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Owner Name *</label>
                    <input
                      type="text"
                      className="form-input"
                      required
                      value={createForm.owner_name}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, owner_name: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">City *</label>
                    <input
                      type="text"
                      className="form-input"
                      required
                      value={createForm.city}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, city: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Cuisine Type *</label>
                    <select
                      className="form-select"
                      required
                      value={createForm.cuisine_type}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, cuisine_type: e.target.value as any }))}
                    >
                      {CUISINE_TYPE_OPTIONS.map(type => (
                        <option key={type} value={type}>{type.replace('_', ' ')}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Phone *</label>
                    <input
                      type="tel"
                      className="form-input"
                      required
                      value={createForm.phone}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, phone: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Estimated Delivery Time</label>
                    <input
                      type="number"
                      className="form-input"
                      min="15"
                      max="120"
                      value={createForm.estimated_delivery_time}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, estimated_delivery_time: Number(e.target.value) }))}
                    />
                  </div>
                  <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                    <label className="form-label">Address *</label>
                    <input
                      type="text"
                      className="form-input"
                      required
                      value={createForm.address}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, address: e.target.value }))}
                    />
                  </div>
                  <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                    <label className="form-label">Description</label>
                    <textarea
                      className="form-input"
                      rows={3}
                      value={createForm.description}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, description: e.target.value }))}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? <span className="loading-spinner"></span> : 'Create Restaurant'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && editForm && (
        <div className="modal-overlay">
          <div className="modal">
            <form onSubmit={handleEdit}>
              <div className="modal-header">
                <h3 className="modal-title">Edit Restaurant</h3>
                <button type="button" className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
              </div>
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
                    <label className="form-label">Owner Name *</label>
                    <input
                      type="text"
                      className="form-input"
                      required
                      value={editForm.owner_name}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, owner_name: e.target.value } : null)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">City *</label>
                    <input
                      type="text"
                      className="form-input"
                      required
                      value={editForm.city}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, city: e.target.value } : null)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Cuisine Type *</label>
                    <select
                      className="form-select"
                      required
                      value={editForm.cuisine_type}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, cuisine_type: e.target.value as any } : null)}
                    >
                      {CUISINE_TYPE_OPTIONS.map(type => (
                        <option key={type} value={type}>{type.replace('_', ' ')}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Phone *</label>
                    <input
                      type="tel"
                      className="form-input"
                      required
                      value={editForm.phone}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, phone: e.target.value } : null)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Estimated Delivery Time</label>
                    <input
                      type="number"
                      className="form-input"
                      min="15"
                      max="120"
                      value={editForm.estimated_delivery_time}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, estimated_delivery_time: Number(e.target.value) } : null)}
                    />
                  </div>
                  <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                    <label className="form-label">Address *</label>
                    <input
                      type="text"
                      className="form-input"
                      required
                      value={editForm.address}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, address: e.target.value } : null)}
                    />
                  </div>
                  <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                    <label className="form-label">Description</label>
                    <textarea
                      className="form-input"
                      rows={3}
                      value={editForm.description}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, description: e.target.value } : null)}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? <span className="loading-spinner"></span> : 'Update Restaurant'}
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

export default RestaurantsPage;