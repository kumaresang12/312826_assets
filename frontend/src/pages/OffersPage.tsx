import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { 
  get_offers, 
  create_offer, 
  update_offer, 
  delete_offer,
  get_restaurants
} from '../api-client';
import type { 
  OfferResponse, 
  OfferRequest, 
  OfferListParams,
  OfferType,
  RestaurantResponse
} from '../types';
import { OFFER_TYPE_OPTIONS } from '../types';

export default function OffersPage() {
  const [offers, setOffers] = useState<OfferResponse[]>([]);
  const [restaurants, setRestaurants] = useState<RestaurantResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingOffer, setEditingOffer] = useState<OfferResponse | null>(null);
  const [formData, setFormData] = useState<OfferRequest>({
    restaurant_id: '',
    title: '',
    description: '',
    offer_type: 'percentage',
    discount_value: 0,
    minimum_order_value: 0,
    maximum_discount: 0,
    valid_from: '',
    valid_until: '',
    usage_limit: 0,
    terms_conditions: ''
  });
  const [filters, setFilters] = useState<OfferListParams>({});

  const loadOffers = async (params: OfferListParams = {}) => {
    try {
      setLoading(true);
      const response = await get_offers(params);
      setOffers(response.items);
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadRestaurants = async () => {
    try {
      const response = await get_restaurants();
      setRestaurants(response.items);
    } catch (err) {
      console.error('Failed to load restaurants:', err);
    }
  };

  useEffect(() => {
    loadOffers(filters);
  }, [filters]);

  useEffect(() => {
    loadRestaurants();
  }, []);

  const handleCreate = async () => {
    try {
      const newOffer = await create_offer(formData);
      setOffers(prev => [...prev, newOffer]);
      setShowModal(false);
      resetForm();
      setToast('Offer created successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleEdit = (offer: OfferResponse) => {
    setEditingOffer(offer);
    setFormData({
      restaurant_id: offer.restaurant_id,
      title: offer.title,
      description: offer.description || '',
      offer_type: offer.offer_type,
      discount_value: offer.discount_value || 0,
      minimum_order_value: offer.minimum_order_value || 0,
      maximum_discount: offer.maximum_discount || 0,
      valid_from: offer.valid_from,
      valid_until: offer.valid_until,
      usage_limit: offer.usage_limit || 0,
      terms_conditions: offer.terms_conditions || ''
    });
    setShowModal(true);
  };

  const handleUpdate = async () => {
    if (!editingOffer) return;
    try {
      const updated = await update_offer(editingOffer.id, formData);
      setOffers(prev => prev.map(o => o.id === updated.id ? updated : o));
      setShowModal(false);
      setEditingOffer(null);
      resetForm();
      setToast('Offer updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this offer?')) return;
    try {
      await delete_offer(id);
      setOffers(prev => prev.filter(o => o.id !== id));
      setToast('Offer deleted successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const resetForm = () => {
    setFormData({
      restaurant_id: '',
      title: '',
      description: '',
      offer_type: 'percentage',
      discount_value: 0,
      minimum_order_value: 0,
      maximum_discount: 0,
      valid_from: '',
      valid_until: '',
      usage_limit: 0,
      terms_conditions: ''
    });
  };

  const columns: Column<OfferResponse>[] = [
    { key: 'title', header: 'Title' },
    { key: 'restaurant_name', header: 'Restaurant' },
    { key: 'offer_type', header: 'Type' },
    { key: 'discount_value', header: 'Discount Value' },
    { 
      key: 'valid_from', 
      header: 'Valid From',
      render: (value) => new Date(value as string).toLocaleDateString()
    },
    { 
      key: 'valid_until', 
      header: 'Valid Until',
      render: (value) => new Date(value as string).toLocaleDateString()
    },
    { key: 'usage_count', header: 'Usage Count' },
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

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Offers</h1>
        <p className="page-subtitle">Manage restaurant offers and promotions</p>
      </div>

      <div className="filters">
        <div className="filters-header">
          <h3>Filters</h3>
        </div>
        <div className="filters-body">
          <div className="form-group">
            <label className="form-label">Restaurant</label>
            <select
              className="form-select"
              value={filters.restaurant_id || ''}
              onChange={(e) => setFilters(prev => ({ ...prev, restaurant_id: e.target.value || undefined }))}
            >
              <option value="">All Restaurants</option>
              {restaurants.map(restaurant => (
                <option key={restaurant.id} value={restaurant.id}>{restaurant.name}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Offer Type</label>
            <select
              className="form-select"
              value={filters.offer_type || ''}
              onChange={(e) => setFilters(prev => ({ ...prev, offer_type: e.target.value as OfferType || undefined }))}
            >
              <option value="">All Types</option>
              {OFFER_TYPE_OPTIONS.map(type => (
                <option key={type} value={type}>{type}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <div className="checkbox-item">
              <input
                type="checkbox"
                className="checkbox-input"
                checked={filters.active || false}
                onChange={(e) => setFilters(prev => ({ ...prev, active: e.target.checked }))}
              />
              <label>Active Only</label>
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Offers</h2>
          <button className="btn btn-primary" onClick={() => setShowModal(true)}>
            + Add Offer
          </button>
        </div>
        <div className="card-body">
          {loading && <div className="loading">Loading offers...</div>}
          {error && <div className="error">{error}</div>}
          {!loading && !error && <DataTable data={offers} columns={columns} />}
        </div>
      </div>

      {showModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">
                {editingOffer ? 'Edit Offer' : 'Add Offer'}
              </h3>
              <button className="icon-btn" onClick={() => {
                setShowModal(false);
                setEditingOffer(null);
                resetForm();
              }}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Restaurant *</label>
                <select
                  className="form-select"
                  value={formData.restaurant_id}
                  onChange={(e) => setFormData(prev => ({ ...prev, restaurant_id: e.target.value }))}
                  required
                >
                  <option value="">Select Restaurant</option>
                  {restaurants.map(restaurant => (
                    <option key={restaurant.id} value={restaurant.id}>{restaurant.name}</option>
                  ))}
                </select>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Title *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.title}
                    onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Offer Type *</label>
                  <select
                    className="form-select"
                    value={formData.offer_type}
                    onChange={(e) => setFormData(prev => ({ ...prev, offer_type: e.target.value as OfferType }))}
                    required
                  >
                    {OFFER_TYPE_OPTIONS.map(type => (
                      <option key={type} value={type}>{type}</option>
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
                  <label className="form-label">Discount Value</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    className="form-input"
                    value={formData.discount_value}
                    onChange={(e) => setFormData(prev => ({ ...prev, discount_value: Number(e.target.value) }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Min Order Value</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    className="form-input"
                    value={formData.minimum_order_value}
                    onChange={(e) => setFormData(prev => ({ ...prev, minimum_order_value: Number(e.target.value) }))}
                  />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Max Discount</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    className="form-input"
                    value={formData.maximum_discount}
                    onChange={(e) => setFormData(prev => ({ ...prev, maximum_discount: Number(e.target.value) }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Usage Limit</label>
                  <input
                    type="number"
                    min="1"
                    className="form-input"
                    value={formData.usage_limit}
                    onChange={(e) => setFormData(prev => ({ ...prev, usage_limit: Number(e.target.value) }))}
                  />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Valid From *</label>
                  <input
                    type="datetime-local"
                    className="form-input"
                    value={formData.valid_from}
                    onChange={(e) => setFormData(prev => ({ ...prev, valid_from: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Valid Until *</label>
                  <input
                    type="datetime-local"
                    className="form-input"
                    value={formData.valid_until}
                    onChange={(e) => setFormData(prev => ({ ...prev, valid_until: e.target.value }))}
                    required
                  />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Terms & Conditions</label>
                <textarea
                  className="form-textarea"
                  value={formData.terms_conditions}
                  onChange={(e) => setFormData(prev => ({ ...prev, terms_conditions: e.target.value }))}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-outline" onClick={() => {
                setShowModal(false);
                setEditingOffer(null);
                resetForm();
              }}>
                Cancel
              </button>
              <button 
                className="btn btn-primary" 
                onClick={editingOffer ? handleUpdate : handleCreate}
              >
                {editingOffer ? 'Update' : 'Create'}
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