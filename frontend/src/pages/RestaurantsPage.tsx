import React, { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { get_restaurants, create_restaurant, update_restaurant, delete_restaurant } from '../api-client';
import type { Restaurant, RestaurantCreate, RestaurantUpdate, RestaurantListParams } from '../types';
import { CUISINE_TYPE_OPTIONS, TIER_OPTIONS, CITY_OPTIONS } from '../types';

export default function RestaurantsPage() {
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingRestaurant, setEditingRestaurant] = useState<Restaurant | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<RestaurantListParams>({});
  const [selectedCities, setSelectedCities] = useState<string[]>([]);
  const [form, setForm] = useState<RestaurantCreate>({
    name: '',
    phone: '',
    address: '',
    city: 'indore',
    cuisine_type: 'indian',
    tier: 'anchor',
    commission_rate: 10,
    hygiene_rating: 5
  });

  const loadData = async (params: RestaurantListParams = {}) => {
    try {
      setLoading(true);
      setError(null);
      const response = await get_restaurants(params);
      setRestaurants(response.items);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData({ ...filters, city: selectedCities.length > 0 ? selectedCities : undefined });
  }, [filters, selectedCities]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleCreate = async () => {
    try {
      setSubmitting(true);
      const newRestaurant = await create_restaurant(form);
      setRestaurants(prev => [newRestaurant, ...prev]);
      setShowModal(false);
      setForm({
        name: '',
        phone: '',
        address: '',
        city: 'indore',
        cuisine_type: 'indian',
        tier: 'anchor',
        commission_rate: 10,
        hygiene_rating: 5
      });
      setToast('Restaurant created successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = async () => {
    if (!editingRestaurant) return;
    try {
      setSubmitting(true);
      const updatedRestaurant = await update_restaurant(editingRestaurant.id, form as RestaurantUpdate);
      setRestaurants(prev => prev.map(r => r.id === updatedRestaurant.id ? updatedRestaurant : r));
      setShowModal(false);
      setEditingRestaurant(null);
      setToast('Restaurant updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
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

  const handleVerificationToggle = async (restaurant: Restaurant) => {
    try {
      const updated = await update_restaurant(restaurant.id, { is_verified: !restaurant.is_verified });
      setRestaurants(prev => prev.map(r => r.id === updated.id ? updated : r));
      setToast(`Restaurant ${updated.is_verified ? 'verified' : 'unverified'} successfully`);
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const openCreateModal = () => {
    setForm({
      name: '',
      phone: '',
      address: '',
      city: 'indore',
      cuisine_type: 'indian',
      tier: 'anchor',
      commission_rate: 10,
      hygiene_rating: 5
    });
    setEditingRestaurant(null);
    setShowModal(true);
  };

  const openEditModal = (restaurant: Restaurant) => {
    setForm({
      name: restaurant.name,
      phone: restaurant.phone,
      address: restaurant.address,
      city: restaurant.city,
      cuisine_type: restaurant.cuisine_type,
      tier: restaurant.tier,
      commission_rate: restaurant.commission_rate,
      hygiene_rating: restaurant.hygiene_rating
    });
    setEditingRestaurant(restaurant);
    setShowModal(true);
  };

  const handleCityToggle = (city: string) => {
    setSelectedCities(prev => 
      prev.includes(city) 
        ? prev.filter(c => c !== city)
        : [...prev, city]
    );
  };

  const columns: Column<Restaurant>[] = [
    { key: 'name', header: 'Name' },
    { key: 'cuisine_type', header: 'Cuisine Type', render: (value) => String(value).replace('_', ' ') },
    { key: 'city', header: 'City', render: (value) => String(value).charAt(0).toUpperCase() + String(value).slice(1) },
    { key: 'tier', header: 'Tier', render: (value) => <span className={`badge badge-${value}`}>{String(value)}</span> },
    { key: 'commission_rate', header: 'Commission %', render: (value) => `${value}%` },
    { key: 'hygiene_rating', header: 'Hygiene Rating', render: (value) => <span className="star-rating">{'★'.repeat(Number(value))}</span> },
    { key: 'is_verified', header: 'Verified', render: (value, row) => 
      <button 
        className={`badge ${value ? 'badge-verified' : 'badge-unverified'}`}
        onClick={() => handleVerificationToggle(row)}
      >
        {value ? '✓ Verified' : '✗ Unverified'}
      </button>
    },
    { key: 'created_at', header: 'Created', render: (value) => new Date(String(value)).toLocaleDateString() },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="icon-btn edit" onClick={() => openEditModal(row)} title="Edit">✏️</button>
        <button className="icon-btn delete" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
      </div>
    )}
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Restaurants</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>
          + Add Restaurant
        </button>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input
            type="text"
            className="filter-input"
            placeholder="Search restaurants..."
            value={filters.search || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Cuisine Type</label>
          <select
            className="filter-input"
            value={filters.cuisine_type || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, cuisine_type: e.target.value as any }))}
          >
            <option value="">All</option>
            {CUISINE_TYPE_OPTIONS.map(type => (
              <option key={type} value={type}>{type.replace('_', ' ')}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Tier</label>
          <select
            className="filter-input"
            value={filters.tier || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, tier: e.target.value as any }))}
          >
            <option value="">All</option>
            {TIER_OPTIONS.map(tier => (
              <option key={tier} value={tier}>{tier}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Verified</label>
          <select
            className="filter-input"
            value={filters.is_verified === undefined ? '' : String(filters.is_verified)}
            onChange={(e) => setFilters(prev => ({ 
              ...prev, 
              is_verified: e.target.value === '' ? undefined : e.target.value === 'true'
            }))}
          >
            <option value="">All</option>
            <option value="true">Verified</option>
            <option value="false">Unverified</option>
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Cities</label>
          <div className="multi-select">
            <button className="filter-input" type="button">
              {selectedCities.length === 0 ? 'Select cities...' : `${selectedCities.length} selected`}
            </button>
            <div className="selected-filters">
              {selectedCities.map(city => (
                <span key={city} className="filter-tag">
                  {city}
                  <button onClick={() => handleCityToggle(city)}>×</button>
                </span>
              ))}
            </div>
          </div>
          <div style={{ marginTop: '8px' }}>
            {CITY_OPTIONS.map(city => (
              <label key={city} className="checkbox-wrapper" style={{ display: 'block', marginBottom: '4px' }}>
                <input
                  type="checkbox"
                  className="checkbox"
                  checked={selectedCities.includes(city)}
                  onChange={() => handleCityToggle(city)}
                />
                {city}
              </label>
            ))}
          </div>
        </div>
      </div>

      {error && <div className="error">{error}</div>}

      <DataTable 
        data={restaurants}
        columns={columns}
        loading={loading}
        emptyMessage="No restaurants found"
      />

      {showModal && (
        <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && setShowModal(false)}>
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">{editingRestaurant ? 'Edit Restaurant' : 'Create Restaurant'}</h2>
              <button className="close-btn" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="form-group">
              <label className="form-label">Name *</label>
              <input
                type="text"
                className="form-input"
                value={form.name}
                onChange={(e) => setForm(prev => ({ ...prev, name: e.target.value }))}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Phone *</label>
              <input
                type="text"
                className="form-input"
                value={form.phone}
                onChange={(e) => setForm(prev => ({ ...prev, phone: e.target.value }))}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Address *</label>
              <textarea
                className="form-input form-textarea"
                value={form.address}
                onChange={(e) => setForm(prev => ({ ...prev, address: e.target.value }))}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">City *</label>
              <select
                className="form-input"
                value={form.city}
                onChange={(e) => setForm(prev => ({ ...prev, city: e.target.value as any }))}
                required
              >
                {CITY_OPTIONS.map(city => (
                  <option key={city} value={city}>{city}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Cuisine Type *</label>
              <select
                className="form-input"
                value={form.cuisine_type}
                onChange={(e) => setForm(prev => ({ ...prev, cuisine_type: e.target.value as any }))}
                required
              >
                {CUISINE_TYPE_OPTIONS.map(type => (
                  <option key={type} value={type}>{type.replace('_', ' ')}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Tier *</label>
              <select
                className="form-input"
                value={form.tier}
                onChange={(e) => setForm(prev => ({ ...prev, tier: e.target.value as any }))}
                required
              >
                {TIER_OPTIONS.map(tier => (
                  <option key={tier} value={tier}>{tier}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Commission Rate % *</label>
              <input
                type="number"
                className="form-input"
                min="8"
                max="12"
                step="0.1"
                value={form.commission_rate}
                onChange={(e) => setForm(prev => ({ ...prev, commission_rate: Number(e.target.value) }))}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Hygiene Rating (1-5)</label>
              <input
                type="number"
                className="form-input"
                min="1"
                max="5"
                value={form.hygiene_rating || ''}
                onChange={(e) => setForm(prev => ({ ...prev, hygiene_rating: Number(e.target.value) }))}
              />
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button 
                className="btn btn-primary" 
                onClick={editingRestaurant ? handleEdit : handleCreate}
                disabled={submitting}
              >
                {submitting ? 'Saving...' : editingRestaurant ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('success') || toast.includes('created') || toast.includes('updated') ? 'success' : 'error'}`}>
          {toast}
        </div>
      )}
    </div>
  );
}