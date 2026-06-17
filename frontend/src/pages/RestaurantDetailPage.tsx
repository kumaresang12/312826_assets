import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_restaurant, update_restaurant, list_menu_items, create_menu_item, update_menu_item, delete_menu_item } from '../api-client';
import type { RestaurantResponse, RestaurantUpdate, MenuItemResponse, MenuItemCreate, MenuItemUpdate, MenuCategory, CuisineType } from '../types';
import { CUISINE_TYPE_OPTIONS, MENU_CATEGORY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function RestaurantDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [restaurant, setRestaurant] = useState<RestaurantResponse | null>(null);
  const [menuItems, setMenuItems] = useState<MenuItemResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showMenuModal, setShowMenuModal] = useState(false);
  const [editMenuItem, setEditMenuItem] = useState<MenuItemResponse | null>(null);
  const [saving, setSaving] = useState(false);
  const [restaurantForm, setRestaurantForm] = useState<RestaurantUpdate>({});
  const [menuForm, setMenuForm] = useState<MenuItemCreate>({
    restaurant_id: id || '',
    name: '',
    price: 0,
    category: 'main',
    is_available: true,
  });

  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [restaurantData, menuData] = await Promise.all([
        get_restaurant(id),
        list_menu_items({ restaurant_id: id, page_size: 100 }),
      ]);
      setRestaurant(restaurantData);
      setMenuItems(menuData.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [id]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const openEditRestaurantModal = () => {
    if (!restaurant) return;
    setRestaurantForm({
      name: restaurant.name,
      address: restaurant.address,
      phone: restaurant.phone,
      email: restaurant.email || undefined,
      cuisine_type: restaurant.cuisine_type,
      commission_rate: restaurant.commission_rate,
      description: restaurant.description || undefined,
      opening_hours: restaurant.opening_hours || undefined,
      is_open: restaurant.is_open,
    });
    setShowEditModal(true);
  };

  const handleUpdateRestaurant = async () => {
    if (!id) return;
    setSaving(true);
    try {
      await update_restaurant(id, restaurantForm);
      setToast({ message: 'Restaurant updated successfully', type: 'success' });
      setShowEditModal(false);
      loadData();
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleCreateMenuItem = async () => {
    setSaving(true);
    try {
      await create_menu_item({ ...menuForm, restaurant_id: id || '' });
      setToast({ message: 'Menu item created successfully', type: 'success' });
      setShowMenuModal(false);
      resetMenuForm();
      loadData();
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateMenuItem = async () => {
    if (!editMenuItem) return;
    setSaving(true);
    try {
      const updateData: MenuItemUpdate = {
        name: menuForm.name,
        price: menuForm.price,
        category: menuForm.category,
        description: menuForm.description,
        prep_time_minutes: menuForm.prep_time_minutes,
        is_available: menuForm.is_available,
      };
      await update_menu_item(editMenuItem.id, updateData);
      setToast({ message: 'Menu item updated successfully', type: 'success' });
      setEditMenuItem(null);
      setShowMenuModal(false);
      resetMenuForm();
      loadData();
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteMenuItem = async (itemId: string) => {
    if (!window.confirm('Are you sure you want to delete this menu item?')) return;
    try {
      await delete_menu_item(itemId);
      setToast({ message: 'Menu item deleted successfully', type: 'success' });
      loadData();
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    }
  };

  const handleToggleAvailability = async (item: MenuItemResponse) => {
    try {
      await update_menu_item(item.id, { is_available: !item.is_available });
      setToast({ message: `Item ${item.is_available ? 'unavailable' : 'available'}`, type: 'success' });
      loadData();
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    }
  };

  const resetMenuForm = () => {
    setMenuForm({
      restaurant_id: id || '',
      name: '',
      price: 0,
      category: 'main',
      is_available: true,
    });
  };

  const openEditMenuModal = (item: MenuItemResponse) => {
    setEditMenuItem(item);
    setMenuForm({
      restaurant_id: item.restaurant_id,
      name: item.name,
      price: item.price,
      category: item.category,
      description: item.description || undefined,
      prep_time_minutes: item.prep_time_minutes,
      is_available: item.is_available,
    });
    setShowMenuModal(true);
  };

  const formatCurrency = (value: number) => `$${value.toFixed(2)}`;
  const formatPercent = (value: number) => `${(value * 100).toFixed(1)}%`;

  const getCuisineBadgeClass = (cuisine: string) => `cuisine-badge cuisine-${cuisine}`;
  const getStatusPillClass = (status: string) => {
    const classes: Record<string, string> = { active: 'pill-green', inactive: 'pill-gray', pending: 'pill-yellow' };
    return classes[status] || 'pill-gray';
  };

  const menuColumns: Column<MenuItemResponse>[] = [
    { key: 'name', header: 'Name' },
    {
      key: 'category',
      header: 'Category',
      render: (value) => <span className="pill pill-blue">{String(value)}</span>,
    },
    {
      key: 'price',
      header: 'Price',
      render: (value) => formatCurrency(Number(value)),
    },
    {
      key: 'is_available',
      header: 'Available',
      render: (value, row) => (
        <div
          className={`toggle ${value ? 'active' : ''}`}
          onClick={(e) => { e.stopPropagation(); handleToggleAvailability(row); }}
        />
      ),
    },
    {
      key: 'prep_time_minutes',
      header: 'Prep Time',
      render: (value) => `${value} min`,
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions-cell" onClick={(e) => e.stopPropagation()}>
          <button className="icon-btn" onClick={() => openEditMenuModal(row)} title="Edit">✏️</button>
          <button className="icon-btn danger" onClick={() => handleDeleteMenuItem(row.id)} title="Delete">🗑️</button>
        </div>
      ),
    },
  ];

  if (loading) return <div className="loading">Loading restaurant details...</div>;
  if (error) return <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>;
  if (!restaurant) return <div className="card">Restaurant not found</div>;

  return (
    <div>
      <div className="detail-header">
        <div>
          <button className="btn btn-secondary" onClick={() => navigate('/restaurants')} style={{ marginBottom: '1rem' }}>
            ← Back to Restaurants
          </button>
          <h1 className="detail-title">{restaurant.name}</h1>
          <div className="detail-meta">
            <span className={getCuisineBadgeClass(restaurant.cuisine_type)}>{restaurant.cuisine_type}</span>
            <span className={`pill ${getStatusPillClass(restaurant.status)}`}>{restaurant.status}</span>
            <span>
              <span className={`status-dot ${restaurant.is_open ? 'open' : 'closed'}`}></span>
              {restaurant.is_open ? 'Open' : 'Closed'}
            </span>
          </div>
        </div>
        <button className="btn btn-primary" onClick={openEditRestaurantModal}>Edit Restaurant</button>
      </div>

      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="detail-grid">
          <div className="detail-item">
            <div className="detail-label">Address</div>
            <div className="detail-value">{restaurant.address}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Phone</div>
            <div className="detail-value">{restaurant.phone}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Email</div>
            <div className="detail-value">{restaurant.email || '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Commission Rate</div>
            <div className="detail-value">{formatPercent(restaurant.commission_rate)}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Opening Hours</div>
            <div className="detail-value">{restaurant.opening_hours || '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Delivery Radius</div>
            <div className="detail-value">{restaurant.delivery_radius_miles} miles</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Rating</div>
            <div className="detail-value">{restaurant.rating ? `${restaurant.rating.toFixed(1)} ⭐` : 'No ratings yet'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Total Orders</div>
            <div className="detail-value">{restaurant.total_orders}</div>
          </div>
        </div>
        {restaurant.description && (
          <div className="detail-item" style={{ marginTop: '1rem' }}>
            <div className="detail-label">Description</div>
            <div className="detail-value">{restaurant.description}</div>
          </div>
        )}
      </div>

      <div className="card">
        <div className="section-title">
          <span>Menu Items ({menuItems.length})</span>
          <button className="btn btn-primary btn-sm" onClick={() => setShowMenuModal(true)}>+ Add Menu Item</button>
        </div>
        {menuItems.length === 0 ? (
          <div className="empty-state">
            <p>No menu items yet</p>
            <button className="btn btn-primary" style={{ marginTop: '1rem' }} onClick={() => setShowMenuModal(true)}>
              Add First Item
            </button>
          </div>
        ) : (
          <DataTable data={menuItems} columns={menuColumns} keyField="id" />
        )}
      </div>

      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Restaurant</h3>
              <button className="icon-btn" onClick={() => setShowEditModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={restaurantForm.name || ''}
                  onChange={(e) => setRestaurantForm({ ...restaurantForm, name: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label required">Address</label>
                <input
                  type="text"
                  className="form-input"
                  value={restaurantForm.address || ''}
                  onChange={(e) => setRestaurantForm({ ...restaurantForm, address: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label required">Phone</label>
                <input
                  type="text"
                  className="form-input"
                  value={restaurantForm.phone || ''}
                  onChange={(e) => setRestaurantForm({ ...restaurantForm, phone: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Email</label>
                <input
                  type="email"
                  className="form-input"
                  value={restaurantForm.email || ''}
                  onChange={(e) => setRestaurantForm({ ...restaurantForm, email: e.target.value || undefined })}
                />
              </div>
              <div className="form-group">
                <label className="form-label required">Cuisine Type</label>
                <select
                  className="form-select"
                  value={restaurantForm.cuisine_type || ''}
                  onChange={(e) => setRestaurantForm({ ...restaurantForm, cuisine_type: e.target.value as CuisineType })}
                >
                  {CUISINE_TYPE_OPTIONS.map((c) => (
                    <option key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Commission Rate</label>
                <input
                  type="number"
                  className="form-input"
                  min="0.15"
                  max="0.18"
                  step="0.01"
                  value={restaurantForm.commission_rate || 0.15}
                  onChange={(e) => setRestaurantForm({ ...restaurantForm, commission_rate: Number(e.target.value) })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-textarea"
                  value={restaurantForm.description || ''}
                  onChange={(e) => setRestaurantForm({ ...restaurantForm, description: e.target.value || undefined })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Opening Hours</label>
                <input
                  type="text"
                  className="form-input"
                  value={restaurantForm.opening_hours || ''}
                  onChange={(e) => setRestaurantForm({ ...restaurantForm, opening_hours: e.target.value || undefined })}
                />
              </div>
              <div className="form-group">
                <label className="form-checkbox">
                  <input
                    type="checkbox"
                    checked={restaurantForm.is_open ?? true}
                    onChange={(e) => setRestaurantForm({ ...restaurantForm, is_open: e.target.checked })}
                  />
                  Currently Open
                </label>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdateRestaurant} disabled={saving}>
                {saving ? 'Saving...' : 'Update'}
              </button>
            </div>
          </div>
        </div>
      )}

      {showMenuModal && (
        <div className="modal-overlay" onClick={() => { setShowMenuModal(false); setEditMenuItem(null); resetMenuForm(); }}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editMenuItem ? 'Edit Menu Item' : 'Add Menu Item'}</h3>
              <button className="icon-btn" onClick={() => { setShowMenuModal(false); setEditMenuItem(null); resetMenuForm(); }}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={menuForm.name}
                  onChange={(e) => setMenuForm({ ...menuForm, name: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label required">Price</label>
                <input
                  type="number"
                  className="form-input"
                  min="0.01"
                  step="0.01"
                  value={menuForm.price}
                  onChange={(e) => setMenuForm({ ...menuForm, price: Number(e.target.value) })}
                />
              </div>
              <div className="form-group">
                <label className="form-label required">Category</label>
                <select
                  className="form-select"
                  value={menuForm.category}
                  onChange={(e) => setMenuForm({ ...menuForm, category: e.target.value as MenuCategory })}
                >
                  {MENU_CATEGORY_OPTIONS.map((c) => (
                    <option key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-textarea"
                  value={menuForm.description || ''}
                  onChange={(e) => setMenuForm({ ...menuForm, description: e.target.value || undefined })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Prep Time (minutes)</label>
                <input
                  type="number"
                  className="form-input"
                  min="1"
                  max="120"
                  value={menuForm.prep_time_minutes || ''}
                  onChange={(e) => setMenuForm({ ...menuForm, prep_time_minutes: e.target.value ? Number(e.target.value) : undefined })}
                />
              </div>
              <div className="form-group">
                <label className="form-checkbox">
                  <input
                    type="checkbox"
                    checked={menuForm.is_available ?? true}
                    onChange={(e) => setMenuForm({ ...menuForm, is_available: e.target.checked })}
                  />
                  Available
                </label>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => { setShowMenuModal(false); setEditMenuItem(null); resetMenuForm(); }}>
                Cancel
              </button>
              <button className="btn btn-primary" onClick={editMenuItem ? handleUpdateMenuItem : handleCreateMenuItem} disabled={saving}>
                {saving ? 'Saving...' : editMenuItem ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}