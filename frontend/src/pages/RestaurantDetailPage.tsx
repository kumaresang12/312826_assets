import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_restaurant, update_restaurant, list_menu_items, create_menu_item, update_menu_item, delete_menu_item } from '../api-client';
import type { RestaurantResponse, RestaurantUpdate, MenuItemResponse, MenuItemCreate, MenuItemUpdate, MenuItemCategory } from '../types';
import { MENU_ITEM_CATEGORY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function RestaurantDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [restaurant, setRestaurant] = useState<RestaurantResponse | null>(null);
  const [menuItems, setMenuItems] = useState<MenuItemResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [showRestaurantModal, setShowRestaurantModal] = useState(false);
  const [showMenuModal, setShowMenuModal] = useState(false);
  const [editingMenu, setEditingMenu] = useState<MenuItemResponse | null>(null);
  const [restaurantForm, setRestaurantForm] = useState<RestaurantUpdate>({});
  const [menuForm, setMenuForm] = useState<MenuItemCreate>({ restaurant_id: '', name: '', price: 0, prep_time_minutes: 15 });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const [r, m] = await Promise.all([
          get_restaurant(id),
          list_menu_items({ restaurant_id: id, page_size: 100 })
        ]);
        setRestaurant(r);
        setMenuItems(m.items);
      } catch (e) {
        setToast((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const openEditRestaurant = () => {
    if (!restaurant) return;
    setRestaurantForm({
      name: restaurant.name,
      cuisine_type: restaurant.cuisine_type,
      address: restaurant.address,
      phone: restaurant.phone,
      description: restaurant.description,
      is_lunch_express: restaurant.is_lunch_express,
      avg_prep_time: restaurant.avg_prep_time,
      commission_rate: restaurant.commission_rate
    });
    setShowRestaurantModal(true);
  };

  const handleRestaurantUpdate = async () => {
    if (!id) return;
    setSaving(true);
    try {
      const updated = await update_restaurant(id, restaurantForm);
      setRestaurant(updated);
      setShowRestaurantModal(false);
      setToast('Restaurant updated');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const openCreateMenu = () => {
    setEditingMenu(null);
    setMenuForm({ restaurant_id: id || '', name: '', price: 0, prep_time_minutes: 15, is_available: true });
    setShowMenuModal(true);
  };

  const openEditMenu = (item: MenuItemResponse) => {
    setEditingMenu(item);
    setMenuForm({
      restaurant_id: item.restaurant_id,
      name: item.name,
      description: item.description,
      price: item.price,
      prep_time_minutes: item.prep_time_minutes,
      category: item.category,
      calories: item.calories,
      protein_grams: item.protein_grams,
      allergens: item.allergens,
      is_available: item.is_available
    });
    setShowMenuModal(true);
  };

  const handleMenuSubmit = async () => {
    setSaving(true);
    try {
      if (editingMenu) {
        const { restaurant_id, ...updateData } = menuForm;
        const updated = await update_menu_item(editingMenu.id, updateData as MenuItemUpdate);
        setMenuItems(m => m.map(x => x.id === updated.id ? updated : x));
        setToast('Menu item updated');
      } else {
        const created = await create_menu_item(menuForm);
        setMenuItems(m => [...m, created]);
        setToast('Menu item created');
      }
      setShowMenuModal(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteMenu = async (menuId: string) => {
    if (!window.confirm('Delete this menu item?')) return;
    try {
      await delete_menu_item(menuId);
      setMenuItems(m => m.filter(x => x.id !== menuId));
      setToast('Menu item deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const toggleAvailability = async (item: MenuItemResponse) => {
    try {
      const updated = await update_menu_item(item.id, { is_available: !item.is_available });
      setMenuItems(m => m.map(x => x.id === updated.id ? updated : x));
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const getCategoryPill = (cat: string) => {
    const colors: Record<string, string> = {
      executive_power: 'pill-purple', budget: 'pill-green', group: 'pill-blue', wellness: 'pill-teal'
    };
    return <span className={`pill ${colors[cat] || 'pill-gray'}`}>{cat.replace(/_/g, ' ')}</span>;
  };

  const menuColumns: Column<MenuItemResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'category', header: 'Category', render: v => v ? getCategoryPill(String(v)) : '-' },
    { key: 'price', header: 'Price', render: v => `$${Number(v).toFixed(2)}` },
    { key: 'prep_time_minutes', header: 'Prep Time', render: v => `${v} min` },
    { key: 'calories', header: 'Calories', render: v => v ? String(v) : '-' },
    {
      key: 'is_available', header: 'Available', render: (v, row) => (
        <button className={`pill ${v ? 'pill-green' : 'pill-red'}`} onClick={() => toggleAvailability(row)} style={{ cursor: 'pointer', border: 'none' }}>
          {v ? 'Yes' : 'No'}
        </button>
      )
    },
    {
      key: 'id', header: 'Actions', render: (_, row) => (
        <div className="actions">
          <button className="btn btn-ghost btn-sm btn-icon" onClick={() => openEditMenu(row)}>✏️</button>
          <button className="btn btn-ghost btn-sm btn-icon" onClick={() => handleDeleteMenu(row.id)}>🗑️</button>
        </div>
      )
    }
  ];

  if (loading) {
    return (
      <div>
        <div className="page-header"><h1 className="page-title">Restaurant Details</h1></div>
        <div className="loading"><div className="spinner" /></div>
      </div>
    );
  }

  if (!restaurant) {
    return (
      <div>
        <div className="page-header"><h1 className="page-title">Restaurant not found</h1></div>
        <button className="btn btn-secondary" onClick={() => navigate('/restaurants')}>← Back</button>
      </div>
    );
  }

  return (
    <div>
      <div className="detail-header">
        <div>
          <button className="btn btn-ghost btn-sm" onClick={() => navigate('/restaurants')}>← Back</button>
          <h1 className="detail-title" style={{ marginTop: '0.5rem' }}>{restaurant.name}</h1>
          <p className="detail-subtitle">{restaurant.cuisine_type} • {restaurant.address}</p>
        </div>
        <button className="btn btn-secondary" onClick={openEditRestaurant}>Edit Restaurant</button>
      </div>
      <div className="detail-grid" style={{ marginBottom: '2rem' }}>
        <div className="detail-section">
          <h3 className="detail-section-title">Details</h3>
          <div className="detail-row"><span className="detail-label">Phone</span><span className="detail-value">{restaurant.phone}</span></div>
          <div className="detail-row"><span className="detail-label">Rating</span><span className="detail-value">⭐ {restaurant.rating?.toFixed(1) || '-'}</span></div>
          <div className="detail-row"><span className="detail-label">Avg Prep Time</span><span className="detail-value">{restaurant.avg_prep_time ? `${restaurant.avg_prep_time} min` : '-'}</span></div>
          <div className="detail-row"><span className="detail-label">Commission</span><span className="detail-value">{restaurant.commission_rate ? `${restaurant.commission_rate}%` : '-'}</span></div>
          <div className="detail-row"><span className="detail-label">Lunch Express</span><span className="detail-value">{restaurant.is_lunch_express ? <span className="badge badge-express">Express</span> : 'No'}</span></div>
        </div>
        <div className="detail-section">
          <h3 className="detail-section-title">Description</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>{restaurant.description || 'No description available'}</p>
        </div>
      </div>
      <div className="page-header" style={{ marginBottom: '1rem' }}>
        <h2 style={{ fontSize: '1.25rem', fontWeight: 600 }}>Menu Items</h2>
        <button className="btn btn-primary" onClick={openCreateMenu}>+ Add Menu Item</button>
      </div>
      <div className="card">
        <DataTable data={menuItems} columns={menuColumns} emptyMessage="No menu items" />
      </div>
      {showRestaurantModal && (
        <div className="modal-overlay" onClick={() => setShowRestaurantModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Restaurant</h2>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowRestaurantModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name</label>
                <input className="form-input" value={restaurantForm.name || ''} onChange={e => setRestaurantForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Cuisine Type</label>
                <input className="form-input" value={restaurantForm.cuisine_type || ''} onChange={e => setRestaurantForm(f => ({ ...f, cuisine_type: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Address</label>
                <input className="form-input" value={restaurantForm.address || ''} onChange={e => setRestaurantForm(f => ({ ...f, address: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Phone</label>
                <input className="form-input" value={restaurantForm.phone || ''} onChange={e => setRestaurantForm(f => ({ ...f, phone: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={restaurantForm.description || ''} onChange={e => setRestaurantForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-checkbox">
                  <input type="checkbox" checked={restaurantForm.is_lunch_express || false} onChange={e => setRestaurantForm(f => ({ ...f, is_lunch_express: e.target.checked }))} />
                  <span>Lunch Express</span>
                </label>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowRestaurantModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleRestaurantUpdate} disabled={saving}>{saving ? 'Saving...' : 'Update'}</button>
            </div>
          </div>
        </div>
      )}
      {showMenuModal && (
        <div className="modal-overlay" onClick={() => setShowMenuModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingMenu ? 'Edit Menu Item' : 'Add Menu Item'}</h2>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowMenuModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name <span className="required">*</span></label>
                <input className="form-input" value={menuForm.name} onChange={e => setMenuForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={menuForm.description || ''} onChange={e => setMenuForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Price <span className="required">*</span></label>
                <input className="form-input" type="number" step="0.01" value={menuForm.price} onChange={e => setMenuForm(f => ({ ...f, price: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Prep Time (min) <span className="required">*</span></label>
                <input className="form-input" type="number" value={menuForm.prep_time_minutes} onChange={e => setMenuForm(f => ({ ...f, prep_time_minutes: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Category</label>
                <select className="form-select" value={menuForm.category || ''} onChange={e => setMenuForm(f => ({ ...f, category: e.target.value as MenuItemCategory || undefined }))}>
                  <option value="">Select category</option>
                  {MENU_ITEM_CATEGORY_OPTIONS.map(c => <option key={c} value={c}>{c.replace(/_/g, ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Calories</label>
                <input className="form-input" type="number" value={menuForm.calories || ''} onChange={e => setMenuForm(f => ({ ...f, calories: e.target.value ? Number(e.target.value) : undefined }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Protein (g)</label>
                <input className="form-input" type="number" value={menuForm.protein_grams || ''} onChange={e => setMenuForm(f => ({ ...f, protein_grams: e.target.value ? Number(e.target.value) : undefined }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Allergens</label>
                <input className="form-input" value={menuForm.allergens || ''} onChange={e => setMenuForm(f => ({ ...f, allergens: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-checkbox">
                  <input type="checkbox" checked={menuForm.is_available !== false} onChange={e => setMenuForm(f => ({ ...f, is_available: e.target.checked }))} />
                  <span>Available</span>
                </label>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowMenuModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleMenuSubmit} disabled={saving || !menuForm.name || menuForm.price <= 0}>
                {saving ? 'Saving...' : editingMenu ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}