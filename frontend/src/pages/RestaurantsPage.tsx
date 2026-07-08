import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { 
  get_restaurants, 
  create_restaurant, 
  update_restaurant, 
  delete_restaurant 
} from '../api-client';
import type { 
  RestaurantResponse, 
  RestaurantRequest, 
  RestaurantListParams,
  CuisineType,
  PriceRange,
  SortBy
} from '../types';
import { 
  CUISINE_TYPE_OPTIONS, 
  PRICE_RANGE_OPTIONS, 
  SORT_BY_OPTIONS, 
  ORDER_OPTIONS 
} from '../types';

export default function RestaurantsPage() {
  const [restaurants, setRestaurants] = useState<RestaurantResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingRestaurant, setEditingRestaurant] = useState<RestaurantResponse | null>(null);
  const [formData, setFormData] = useState<RestaurantRequest>({
    name: '',
    description: '',
    cuisine_type: 'indian',
    address: '',
    neighborhood: '',
    phone: '',
    email: '',
    website: '',
    price_range: '$',
    delivery_available: true,
    pickup_available: true,
    delivery_fee: 0,
    minimum_order: 0,
    average_delivery_time: 30,
    commission_rate: 0.2
  });
  const [filters, setFilters] = useState<RestaurantListParams>({});
  const [filtersOpen, setFiltersOpen] = useState(true);
  const [selectedPriceRanges, setSelectedPriceRanges] = useState<PriceRange[]>([]);

  const loadData = async (params: RestaurantListParams = {}) => {
    try {
      setLoading(true);
      const response = await get_restaurants(params);
      setRestaurants(response.items);
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const params = { ...filters };
    if (selectedPriceRanges.length > 0) {
      params.price_range = selectedPriceRanges;
    }
    loadData(params);
  }, [filters, selectedPriceRanges]);

  const handleCreate = async () => {
    try {
      const newRestaurant = await create_restaurant(formData);
      setRestaurants(prev => [...prev, newRestaurant]);
      setShowModal(false);
      resetForm();
      setToast('Restaurant created successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleEdit = (restaurant: RestaurantResponse) => {
    setEditingRestaurant(restaurant);
    setFormData({
      name: restaurant.name,
      description: restaurant.description || '',
      cuisine_type: restaurant.cuisine_type,
      address: restaurant.address,
      neighborhood: restaurant.neighborhood || '',
      phone: restaurant.phone,
      email: restaurant.email,
      website: restaurant.website || '',
      price_range: restaurant.price_range,
      delivery_available: restaurant.delivery_available,
      pickup_available: restaurant.pickup_available,
      delivery_fee: restaurant.delivery_fee || 0,
      minimum_order: restaurant.minimum_order || 0,
      average_delivery_time: restaurant.average_delivery_time || 30,
      commission_rate: restaurant.commission_rate || 0.2
    });
    setShowModal(true);
  };

  const handleUpdate = async () => {
    if (!editingRestaurant) return;
    try {
      const updated = await update_restaurant(editingRestaurant.id, formData);
      setRestaurants(prev => prev.map(r => r.id === updated.id ? updated : r));
      setShowModal(false);
      setEditingRestaurant(null);
      resetForm();
      setToast('Restaurant updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this restaurant?')) return;
    try {
      await delete_restaurant(id);
      setRestaurants(prev => prev.filter(r => r.id !== id));
      setToast('Restaurant deleted successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      cuisine_type: 'indian',
      address: '',
      neighborhood: '',
      phone: '',
      email: '',
      website: '',
      price_range: '$',
      delivery_available: true,
      pickup_available: true,
      delivery_fee: 0,
      minimum_order: 0,
      average_delivery_time: 30,
      commission_rate: 0.2
    });
  };

  const renderRating = (rating?: number) => {
    if (!rating) return '-';
    const stars = [];
    for (let i = 1; i <= 5; i++) {
      stars.push(
        <span key={i} className={i <= rating ? 'rating-stars' : ''}>★</span>
      );
    }
    return <div className="rating-stars">{stars}</div>;
  };

  const renderPriceRange = (priceRange: PriceRange) => {
    const className = priceRange === '$' ? 'price-low' : priceRange === '$$' ? 'price-medium' : 'price-high';
    return <span className={`price-badge ${className}`}>{priceRange}</span>;
  };

  const columns: Column<RestaurantResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'cuisine_type', header: 'Cuisine' },
    { 
      key: 'price_range', 
      header: 'Price Range',
      render: (value) => renderPriceRange(value as PriceRange)
    },
    { key: 'neighborhood', header: 'Neighborhood' },
    { 
      key: 'rating', 
      header: 'Rating',
      render: (value) => renderRating(value as number)
    },
    { key: 'review_count', header: 'Reviews' },
    { 
      key: 'delivery_available', 
      header: 'Delivery',
      render: (value) => value ? '✓' : '✗'
    },
    { key: 'average_delivery_time', header: 'Delivery Time (min)' },
    { 
      key: 'is_active', 
      header: 'Status',
      render: (value) => (
        <span className={`status-pill ${value ? 'status-active' : 'status-inactive'}`}>
          {value ? 'Active' : 'Inactive'}
        </span>
      )
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="icon-btn" onClick={() => handleEdit(row)}>✏️</button>
          <button className="icon-btn" onClick={() => handleDelete(row.id)}>🗑️</button>
        </div>
      )
    }
  ];

  const handlePriceRangeChange = (priceRange: PriceRange, checked: boolean) => {
    if (checked) {
      setSelectedPriceRanges(prev => [...prev, priceRange]);
    } else {
      setSelectedPriceRanges(prev => prev.filter(p => p !== priceRange));
    }
  };

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Restaurants</h1>
        <p className="page-subtitle">Manage restaurant listings and information</p>
      </div>

      <div className="filters">
        <div className="filters-header" onClick={() => setFiltersOpen(!filtersOpen)}>
          <h3>Filters</h3>
          <span className={`collapse-icon ${filtersOpen ? 'open' : ''}`}>▼</span>
        </div>
        {filtersOpen && (
          <div className="filters-body">
            <div className="form-group">
              <label className="form-label">Search</label>
              <input
                type="text"
                className="form-input"
                value={filters.search || ''}
                onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
                placeholder="Search restaurants..."
              />
            </div>
            <div className="form-group">
              <label className="form-label">Cuisine</label>
              <select
                className="form-select"
                value={filters.cuisine || ''}
                onChange={(e) => setFilters(prev => ({ ...prev, cuisine: e.target.value as CuisineType || undefined }))}
              >
                <option value="">All Cuisines</option>
                {CUISINE_TYPE_OPTIONS.map(cuisine => (
                  <option key={cuisine} value={cuisine}>{cuisine}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Price Range</label>
              <div className="checkbox-group">
                {PRICE_RANGE_OPTIONS.map(range => (
                  <div key={range} className="checkbox-item">
                    <input
                      type="checkbox"
                      className="checkbox-input"
                      checked={selectedPriceRanges.includes(range)}
                      onChange={(e) => handlePriceRangeChange(range, e.target.checked)}
                    />
                    <label>{range}</label>
                  </div>
                ))}
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Neighborhood</label>
              <input
                type="text"
                className="form-input"
                value={filters.neighborhood || ''}
                onChange={(e) => setFilters(prev => ({ ...prev, neighborhood: e.target.value }))}
                placeholder="Enter neighborhood..."
              />
            </div>
            <div className="form-group">
              <label className="form-label">Min Rating</label>
              <input
                type="number"
                min="1"
                max="5"
                className="form-input"
                value={filters.rating_min || ''}
                onChange={(e) => setFilters(prev => ({ ...prev, rating_min: Number(e.target.value) || undefined }))}
              />
            </div>
            <div className="form-group">
              <div className="checkbox-item">
                <input
                  type="checkbox"
                  className="checkbox-input"
                  checked={filters.delivery_available || false}
                  onChange={(e) => setFilters(prev => ({ ...prev, delivery_available: e.target.checked }))}
                />
                <label>Delivery Available</label>
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Sort By</label>
              <select
                className="form-select"
                value={filters.sort_by || 'rating'}
                onChange={(e) => setFilters(prev => ({ ...prev, sort_by: e.target.value as SortBy }))}
              >
                {SORT_BY_OPTIONS.map(option => (
                  <option key={option} value={option}>{option}</option>
                ))}
              </select>
            </div>
          </div>
        )}
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Restaurants</h2>
          <button className="btn btn-primary" onClick={() => setShowModal(true)}>
            + Add Restaurant
          </button>
        </div>
        <div className="card-body">
          {loading && <div className="loading">Loading restaurants...</div>}
          {error && <div className="error">{error}</div>}
          {!loading && !error && <DataTable data={restaurants} columns={columns} />}
        </div>
      </div>

      {showModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">
                {editingRestaurant ? 'Edit Restaurant' : 'Add Restaurant'}
              </h3>
              <button className="icon-btn" onClick={() => {
                setShowModal(false);
                setEditingRestaurant(null);
                resetForm();
              }}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.name}
                    onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Cuisine Type *</label>
                  <select
                    className="form-select"
                    value={formData.cuisine_type}
                    onChange={(e) => setFormData(prev => ({ ...prev, cuisine_type: e.target.value as CuisineType }))}
                    required
                  >
                    {CUISINE_TYPE_OPTIONS.map(cuisine => (
                      <option key={cuisine} value={cuisine}>{cuisine}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-textarea"
                  value={formData.description}
                  onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Address *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.address}
                    onChange={(e) => setFormData(prev => ({ ...prev, address: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Neighborhood</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.neighborhood}
                    onChange={(e) => setFormData(prev => ({ ...prev, neighborhood: e.target.value }))}
                  />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Phone *</label>
                  <input
                    type="tel"
                    className="form-input"
                    value={formData.phone}
                    onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Email *</label>
                  <input
                    type="email"
                    className="form-input"
                    value={formData.email}
                    onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                    required
                  />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Website</label>
                  <input
                    type="url"
                    className="form-input"
                    value={formData.website}
                    onChange={(e) => setFormData(prev => ({ ...prev, website: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Price Range *</label>
                  <select
                    className="form-select"
                    value={formData.price_range}
                    onChange={(e) => setFormData(prev => ({ ...prev, price_range: e.target.value as PriceRange }))}
                    required
                  >
                    {PRICE_RANGE_OPTIONS.map(range => (
                      <option key={range} value={range}>{range}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="checkbox-item">
                  <input
                    type="checkbox"
                    className="checkbox-input"
                    checked={formData.delivery_available}
                    onChange={(e) => setFormData(prev => ({ ...prev, delivery_available: e.target.checked }))}
                  />
                  <label>Delivery Available</label>
                </div>
                <div className="checkbox-item">
                  <input
                    type="checkbox"
                    className="checkbox-input"
                    checked={formData.pickup_available}
                    onChange={(e) => setFormData(prev => ({ ...prev, pickup_available: e.target.checked }))}
                  />
                  <label>Pickup Available</label>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Delivery Fee ($)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    className="form-input"
                    value={formData.delivery_fee}
                    onChange={(e) => setFormData(prev => ({ ...prev, delivery_fee: Number(e.target.value) }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Minimum Order ($)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    className="form-input"
                    value={formData.minimum_order}
                    onChange={(e) => setFormData(prev => ({ ...prev, minimum_order: Number(e.target.value) }))}
                  />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Avg Delivery Time (min)</label>
                  <input
                    type="number"
                    min="10"
                    max="120"
                    className="form-input"
                    value={formData.average_delivery_time}
                    onChange={(e) => setFormData(prev => ({ ...prev, average_delivery_time: Number(e.target.value) }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Commission Rate</label>
                  <input
                    type="number"
                    min="0.18"
                    max="0.22"
                    step="0.01"
                    className="form-input"
                    value={formData.commission_rate}
                    onChange={(e) => setFormData(prev => ({ ...prev, commission_rate: Number(e.target.value) }))}
                  />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-outline" onClick={() => {
                setShowModal(false);
                setEditingRestaurant(null);
                resetForm();
              }}>
                Cancel
              </button>
              <button 
                className="btn btn-primary" 
                onClick={editingRestaurant ? handleUpdate : handleCreate}
              >
                {editingRestaurant ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">
          {toast}
        </div>
      )}
    </div>
  );
}