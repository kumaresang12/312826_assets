import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_restaurant, update_restaurant, list_menu_items, create_menu_item, update_menu_item, delete_menu_item } from '../api-client';
import type { RestaurantResponse, RestaurantUpdate, MenuItemResponse, MenuItemCreate, MenuItemUpdate } from '../types';
import { CUISINE_OPTIONS, PRICE_RANGE_OPTIONS } from '../types';
export default function RestaurantDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [restaurant, setRestaurant] = useState<RestaurantResponse | null>(null);
  const [menuItems, setMenuItems] = useState<MenuItemResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [editModal, setEditModal] = useState(false);
  const [menuModal, setMenuModal] = useState(false);
  const [editMenuItem, setEditMenuItem] = useState<MenuItemResponse | null>(null);
  const [form, setForm] = useState<RestaurantUpdate>({});
  const [menuForm, setMenuForm] = useState<MenuItemCreate>({ name: '', price: 0, category: '' });
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      setLoading(true);
      try {
        const [r, m] = await Promise.all([get_restaurant(id), list_menu_items(id)]);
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
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const openEdit = () => {
    if (!restaurant) return;
    setForm({ name: restaurant.name, cuisine: restaurant.cuisine, address: restaurant.address, phone: restaurant.phone, price_range: restaurant.price_range, avg_delivery_time_minutes: restaurant.avg_delivery_time_minutes, temperature_guaranteed: restaurant.temperature_guaranteed, is_active: restaurant.is_active });
    setEditModal(true);
  };
  const saveRestaurant = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      const updated = await update_restaurant(id, form);
      setRestaurant(updated);
      setEditModal(false);
      setToast('Restaurant updated');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const openMenuCreate = () => {
    setEditMenuItem(null);
    setMenuForm({ name: '', price: 0, category: '' });
    setMenuModal(true);
  };
  const openMenuEdit = (m: MenuItemResponse) => {
    setEditMenuItem(m);
    setMenuForm({ name: m.name, description: m.description, price: m.price, category: m.category, calories: m.calories, is_vegetarian: m.is_vegetarian, is_vegan: m.is_vegan, is_gluten_free: m.is_gluten_free, is_available: m.is_available });
    setMenuModal(true);
  };
  const saveMenuItem = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      if (editMenuItem) {
        const updated = await update_menu_item(editMenuItem.id, menuForm as MenuItemUpdate);
        setMenuItems(prev => prev.map(m => m.id === updated.id ? updated : m));
        setToast('Menu item updated');
      } else {
        const created = await create_menu_item(id, menuForm);
        setMenuItems(prev => [...prev, created]);
        setToast('Menu item created');
      }
      setMenuModal(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDeleteMenuItem = async (mid: string) => {
    if (!window.confirm('Delete this menu item?')) return;
    try {
      await delete_menu_item(mid);
      setMenuItems(prev => prev.filter(m => m.id !== mid));
      setToast('Menu item deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const toggleAvailability = async (m: MenuItemResponse) => {
    try {
      const updated = await update_menu_item(m.id, { is_available: !m.is_available });
      setMenuItems(prev => prev.map(x => x.id === updated.id ? updated : x));
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  if (loading) return <div className="loading">Loading...</div>;
  if (!restaurant) return <div className="empty-state"><p>Restaurant not found</p></div>;
  return (
    <div className="detail-page">
      <div className="detail-header">
        <div>
          <h1 className="detail-title">{restaurant.name}</h1>
          <span className="pill pill-gray">{restaurant.cuisine}</span>
          {restaurant.temperature_guaranteed && <span className="badge badge-temp" style={{ marginLeft: '0.5rem' }}>🌡️ Guaranteed</span>}
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate('/restaurants')}>← Back</button>
          <button className="btn btn-primary" onClick={openEdit}>Edit</button>
        </div>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Address</div><div className="detail-value">{restaurant.address}</div></div>
          <div className="detail-item"><div className="detail-label">Phone</div><div className="detail-value">{restaurant.phone}</div></div>
          <div className="detail-item"><div className="detail-label">Price Range</div><div className="detail-value">{restaurant.price_range}</div></div>
          <div className="detail-item"><div className="detail-label">Rating</div><div className="detail-value">⭐ {restaurant.rating.toFixed(1)}</div></div>
          <div className="detail-item"><div className="detail-label">Avg Delivery Time</div><div className="detail-value">{restaurant.avg_delivery_time_minutes} min</div></div>
          <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value">{restaurant.is_active ? <span className="pill pill-green">Active</span> : <span className="pill pill-gray">Inactive</span>}</div></div>
        </div>
      </div>
      <div className="page-header" style={{ marginTop: '1.5rem' }}>
        <h2 className="section-title">Menu Items</h2>
        <button className="btn btn-primary btn-sm" onClick={openMenuCreate}>+ Add Menu Item</button>
      </div>
      {menuItems.length === 0 ? <div className="empty-state"><p>No menu items yet</p></div> : (
        <div className="table-container">
          <table className="table">
            <thead>
              <tr><th>Name</th><th>Category</th><th>Price</th><th>Calories</th><th>Available</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {menuItems.map(m => (
                <tr key={m.id}>
                  <td>{m.name}{m.is_vegetarian && ' 🥬'}{m.is_vegan && ' 🌱'}{m.is_gluten_free && ' 🌾'}</td>
                  <td>{m.category}</td>
                  <td>${m.price.toFixed(2)}</td>
                  <td>{m.calories || '—'}</td>
                  <td><div className={`toggle ${m.is_available ? 'active' : ''}`} onClick={() => toggleAvailability(m)} /></td>
                  <td>
                    <div className="actions">
                      <button className="icon-btn" onClick={() => openMenuEdit(m)}>✏️</button>
                      <button className="icon-btn" onClick={() => handleDeleteMenuItem(m.id)}>🗑️</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {editModal && (
        <div className="modal-overlay" onClick={() => setEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Edit Restaurant</h2><button className="modal-close" onClick={() => setEditModal(false)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Name</label><input className="form-input" value={form.name || ''} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Cuisine</label><select className="form-select" value={form.cuisine || ''} onChange={e => setForm(f => ({ ...f, cuisine: e.target.value as typeof form.cuisine }))}>{CUISINE_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Address</label><input className="form-input" value={form.address || ''} onChange={e => setForm(f => ({ ...f, address: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Phone</label><input className="form-input" value={form.phone || ''} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Price Range</label><select className="form-select" value={form.price_range || ''} onChange={e => setForm(f => ({ ...f, price_range: e.target.value as typeof form.price_range }))}>{PRICE_RANGE_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Avg Delivery Time</label><input type="number" className="form-input" value={form.avg_delivery_time_minutes || ''} onChange={e => setForm(f => ({ ...f, avg_delivery_time_minutes: e.target.value ? Number(e.target.value) : undefined }))} /></div>
              <div className="form-group"><label className="form-checkbox"><input type="checkbox" checked={form.temperature_guaranteed || false} onChange={e => setForm(f => ({ ...f, temperature_guaranteed: e.target.checked }))} />Temperature Guaranteed</label></div>
              <div className="form-group"><label className="form-checkbox"><input type="checkbox" checked={form.is_active !== false} onChange={e => setForm(f => ({ ...f, is_active: e.target.checked }))} />Active</label></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setEditModal(false)}>Cancel</button><button className="btn btn-primary" onClick={saveRestaurant} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {menuModal && (
        <div className="modal-overlay" onClick={() => setMenuModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">{editMenuItem ? 'Edit Menu Item' : 'Add Menu Item'}</h2><button className="modal-close" onClick={() => setMenuModal(false)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Name</label><input className="form-input" value={menuForm.name} onChange={e => setMenuForm(f => ({ ...f, name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={menuForm.description || ''} onChange={e => setMenuForm(f => ({ ...f, description: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label required">Price</label><input type="number" step="0.01" className="form-input" value={menuForm.price} onChange={e => setMenuForm(f => ({ ...f, price: Number(e.target.value) }))} /></div>
              <div className="form-group"><label className="form-label required">Category</label><input className="form-input" value={menuForm.category} onChange={e => setMenuForm(f => ({ ...f, category: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Calories</label><input type="number" className="form-input" value={menuForm.calories || ''} onChange={e => setMenuForm(f => ({ ...f, calories: e.target.value ? Number(e.target.value) : undefined }))} /></div>
              <div className="form-group"><label className="form-checkbox"><input type="checkbox" checked={menuForm.is_vegetarian || false} onChange={e => setMenuForm(f => ({ ...f, is_vegetarian: e.target.checked }))} />Vegetarian</label></div>
              <div className="form-group"><label className="form-checkbox"><input type="checkbox" checked={menuForm.is_vegan || false} onChange={e => setMenuForm(f => ({ ...f, is_vegan: e.target.checked }))} />Vegan</label></div>
              <div className="form-group"><label className="form-checkbox"><input type="checkbox" checked={menuForm.is_gluten_free || false} onChange={e => setMenuForm(f => ({ ...f, is_gluten_free: e.target.checked }))} />Gluten Free</label></div>
              <div className="form-group"><label className="form-checkbox"><input type="checkbox" checked={menuForm.is_available !== false} onChange={e => setMenuForm(f => ({ ...f, is_available: e.target.checked }))} />Available</label></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setMenuModal(false)}>Cancel</button><button className="btn btn-primary" onClick={saveMenuItem} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}