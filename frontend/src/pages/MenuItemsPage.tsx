import React, { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { get_menu_items, create_menu_item, update_menu_item, delete_menu_item, get_restaurants } from '../api-client';
import type { MenuItem, MenuItemCreate, MenuItemUpdate, MenuItemListParams, Restaurant } from '../types';
import { CATEGORY_OPTIONS } from '../types';

export default function MenuItemsPage() {
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<MenuItemListParams>({});
  const [form, setForm] = useState<MenuItemCreate>({
    restaurant_id: '',
    name: '',
    description: '',
    price: 0,
    category: 'mains',
    is_available: true
  });

  const loadData = async (params: MenuItemListParams = {}) => {
    try {
      setLoading(true);
      setError(null);
      const response = await get_menu_items(params);
      setMenuItems(response.items);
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
    loadData(filters);
  }, [filters]);

  useEffect(() => {
    loadRestaurants();
  }, []);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const getRestaurantName = (restaurantId: string) => {
    const restaurant = restaurants.find(r => r.id === restaurantId);
    return restaurant ? restaurant.name : 'Unknown Restaurant';
  };

  const handleCreate = async () => {
    try {
      setSubmitting(true);
      const newItem = await create_menu_item(form);
      setMenuItems(prev => [newItem, ...prev]);
      setShowModal(false);
      setForm({
        restaurant_id: '',
        name: '',
        description: '',
        price: 0,
        category: 'mains',
        is_available: true
      });
      setToast('Menu item created successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = async () => {
    if (!editingItem) return;
    try {
      setSubmitting(true);
      const updatedItem = await update_menu_item(editingItem.id, form as MenuItemUpdate);
      setMenuItems(prev => prev.map(item => item.id === updatedItem.id ? updatedItem : item));
      setShowModal(false);
      setEditingItem(null);
      setToast('Menu item updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this menu item?')) return;
    try {
      await delete_menu_item(id);
      setMenuItems(prev => prev.filter(item => item.id !== id));
      setToast('Menu item deleted successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleAvailabilityToggle = async (item: MenuItem) => {
    try {
      const updated = await update_menu_item(item.id, { is_available: !item.is_available });
      setMenuItems(prev => prev.map(i => i.id === updated.id ? updated : i));
      setToast(`Menu item marked as ${updated.is_available ? 'available' : 'unavailable'}`);
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const openCreateModal = () => {
    setForm({
      restaurant_id: '',
      name: '',
      description: '',
      price: 0,
      category: 'mains',
      is_available: true
    });
    setEditingItem(null);
    setShowModal(true);
  };

  const openEditModal = (item: MenuItem) => {
    setForm({
      restaurant_id: item.restaurant_id,
      name: item.name,
      description: item.description,
      price: item.price,
      category: item.category,
      is_available: item.is_available
    });
    setEditingItem(item);
    setShowModal(true);
  };

  const columns: Column<MenuItem>[] = [
    { key: 'name', header: 'Name' },
    { key: 'restaurant_id', header: 'Restaurant', render: (value) => getRestaurantName(String(value)) },
    { key: 'category', header: 'Category', render: (value) => String(value).replace('_', ' ') },
    { key: 'price', header: 'Price', render: (value) => <span className="currency">₹{Number(value).toFixed(2)}</span> },
    { key: 'is_available', header: 'Available', render: (value, row) => 
      <button 
        className={`badge ${value ? 'badge-delivered' : 'badge-cancelled'}`}
        onClick={() => handleAvailabilityToggle(row)}
      >
        {value ? 'Available' : 'Unavailable'}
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
        <h1 className="page-title">Menu Items</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>
          + Add Menu Item
        </button>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input
            type="text"
            className="filter-input"
            placeholder="Search menu items..."
            value={filters.search || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Restaurant</label>
          <select
            className="filter-input"
            value={filters.restaurant_id || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, restaurant_id: e.target.value }))}
          >
            <option value="">All Restaurants</option>
            {restaurants.map(restaurant => (
              <option key={restaurant.id} value={restaurant.id}>{restaurant.name}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Category</label>
          <select
            className="filter-input"
            value={filters.category || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, category: e.target.value as any }))}
          >
            <option value="">All Categories</option>
            {CATEGORY_OPTIONS.map(category => (
              <option key={category} value={category}>{category}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Availability</label>
          <select
            className="filter-input"
            value={filters.is_available === undefined ? '' : String(filters.is_available)}
            onChange={(e) => setFilters(prev => ({ 
              ...prev, 
              is_available: e.target.value === '' ? undefined : e.target.value === 'true'
            }))}
          >
            <option value="">All</option>
            <option value="true">Available</option>
            <option value="false">Unavailable</option>
          </select>
        </div>
      </div>

      {error && <div className="error">{error}</div>}

      <DataTable 
        data={menuItems}
        columns={columns}
        loading={loading}
        emptyMessage="No menu items found"
      />

      {showModal && (
        <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && setShowModal(false)}>
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">{editingItem ? 'Edit Menu Item' : 'Create Menu Item'}</h2>
              <button className="close-btn" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="form-group">
              <label className="form-label">Restaurant *</label>
              <select
                className="form-input"
                value={form.restaurant_id}
                onChange={(e) => setForm(prev => ({ ...prev, restaurant_id: e.target.value }))}
                required
                disabled={!!editingItem}
              >
                <option value="">Select Restaurant</option>
                {restaurants.map(restaurant => (
                  <option key={restaurant.id} value={restaurant.id}>{restaurant.name}</option>
                ))}
              </select>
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
              <label className="form-label">Description *</label>
              <textarea
                className="form-input form-textarea"
                value={form.description}
                onChange={(e) => setForm(prev => ({ ...prev, description: e.target.value }))}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Price *</label>
              <input
                type="number"
                className="form-input"
                min="0"
                step="0.01"
                value={form.price}
                onChange={(e) => setForm(prev => ({ ...prev, price: Number(e.target.value) }))}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Category *</label>
              <select
                className="form-input"
                value={form.category}
                onChange={(e) => setForm(prev => ({ ...prev, category: e.target.value as any }))}
                required
              >
                {CATEGORY_OPTIONS.map(category => (
                  <option key={category} value={category}>{category}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="checkbox-wrapper">
                <input
                  type="checkbox"
                  className="checkbox"
                  checked={form.is_available}
                  onChange={(e) => setForm(prev => ({ ...prev, is_available: e.target.checked }))}
                />
                Available
              </label>
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button 
                className="btn btn-primary" 
                onClick={editingItem ? handleEdit : handleCreate}
                disabled={submitting}
              >
                {submitting ? 'Saving...' : editingItem ? 'Update' : 'Create'}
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