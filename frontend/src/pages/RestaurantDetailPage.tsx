import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_restaurant, update_restaurant, list_menu_items, create_menu_item, update_menu_item, delete_menu_item } from '../api-client';
import type { RestaurantResponse, RestaurantUpdate, MenuItemResponse, MenuItemCreate, MenuItemUpdate, RestaurantStatus } from '../types';
import { RESTAURANT_STATUS_OPTIONS } from '../types';

export default function RestaurantDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [restaurant, setRestaurant] = useState<RestaurantResponse | null>(null);
  const [menuItems, setMenuItems] = useState<MenuItemResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [menuModalOpen, setMenuModalOpen] = useState(false);
  const [editMenuItem, setEditMenuItem] = useState<MenuItemResponse | null>(null);
  const [form, setForm] = useState<RestaurantUpdate>({});
  const [menuForm, setMenuForm] = useState<MenuItemCreate>({ restaurant_id: '', name: '', price: 0, category: '' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      if (!id) return;
      setLoading(true);
      try {
        const [rest, items] = await Promise.all([
          get_restaurant(id),
          list_menu_items({ restaurant_id: id, page_size: 100 })
        ]);
        setRestaurant(rest);
        setMenuItems(items.items);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(null), 3000); };

  const openEditRestaurant = () => {
    if (!restaurant) return;
    setForm({
      name: restaurant.name,
      description: restaurant.description || '',
      address: restaurant.address,
      phone: restaurant.phone,
      email: restaurant.email || '',
      cuisine_type: restaurant.cuisine_type,
      fssai_license_number: restaurant.fssai_license_number || '',
      commission_rate: restaurant.commission_rate,
      average_prep_time_minutes: restaurant.average_prep_time_minutes,
      is_featured: restaurant.is_featured,
      status: restaurant.status
    });
    setEditModalOpen(true);
  };

  const handleUpdateRestaurant = async () => {
    if (!id) return;
    setSaving(true);
    try {
      const updated = await update_restaurant(id, form);
      setRestaurant(updated);
      setEditModalOpen(false);
      showToast('Restaurant updated');
    } catch (e) {
      showToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const openAddMenuItem = () => {
    setEditMenuItem(null);
    setMenuForm({ restaurant_id: id || '', name: '', price: 0, category: '', is_vegetarian: false, is_available: true, prep_time_minutes: 15 });
    setMenuModalOpen(true);
  };

  const openEditMenuItem = (item: MenuItemResponse) => {
    setEditMenuItem(item);
    setMenuForm({
      restaurant_id: item.restaurant_id,
      name: item.name,
      description: item.description || '',
      price: item.price,
      category: item.category,
      is_vegetarian: item.is_vegetarian,
      is_available: item.is_available,
      prep_time_minutes: item.prep_time_minutes
    });
    setMenuModalOpen(true);
  };

  const handleSubmitMenuItem = async () => {
    setSaving(true);
    try {
      if (editMenuItem) {
        const { restaurant_id, ...updateData } = menuForm;
        const updated = await update_menu_item(editMenuItem.id, updateData as MenuItemUpdate);
        setMenuItems(menuItems.map(i => i.id === updated.id ? updated : i));
        showToast('Menu item updated');
      } else {
        const created = await create_menu_item(menuForm);
        setMenuItems([...menuItems, created]);
        showToast('Menu item created');
      }
      setMenuModalOpen(false);
    } catch (e) {
      showToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteMenuItem = async (itemId: string) => {
    if (!window.confirm('Delete this menu item?')) return;
    try {
      await delete_menu_item(itemId);
      setMenuItems(menuItems.filter(i => i.id !== itemId));
      showToast('Menu item deleted');
    } catch (e) {
      showToast((e as Error).message);
    }
  };

  const formatCurrency = (val: number) => `₹${val.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`;
  const formatDate = (d: string) => new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!restaurant) return <div className="error">Restaurant not found</div>;

  return (
    <div className="detail-page">
      <div className="detail-header">
        <div>
          <h1 className="detail-title">{restaurant.name}</h1>
          <p className="detail-subtitle">{restaurant.cuisine_type} • {restaurant.address}</p>
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>Back</button>
          <button className="btn btn-primary" onClick={openEditRestaurant}>Edit</button>
        </div>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-item"><label>Status</label><p><span className={`pill ${restaurant.status === 'active' ? 'pill-green' : restaurant.status === 'inactive' ? 'pill-gray' : 'pill-yellow'}`}>{restaurant.status}</span></p></div>
          <div className="detail-item"><label>Phone</label><p>{restaurant.phone}</p></div>
          <div className="detail-item"><label>Email</label><p>{restaurant.email || '-'}</p></div>
          <div className="detail-item"><label>Rating</label><p>{restaurant.rating ? `${restaurant.rating.toFixed(1)} ⭐` : 'No ratings'}</p></div>
          <div className="detail-item"><label>Total Orders</label><p>{restaurant.total_orders}</p></div>
          <div className="detail-item"><label>Commission Rate</label><p>{restaurant.commission_rate}%</p></div>
          <div className="detail-item"><label>Avg Prep Time</label><p>{restaurant.average_prep_time_minutes} min</p></div>
          <div className="detail-item"><label>Featured</label><p>{restaurant.is_featured ? 'Yes' : 'No'}</p></div>
          <div className="detail-item"><label>FSSAI License</label><p>{restaurant.fssai_license_number || '-'}</p></div>
          <div className="detail-item"><label>Created</label><p>{formatDate(restaurant.created_at)}</p></div>
        </div>
        {restaurant.description && (
          <div className="detail-item" style={{ marginTop: '1rem' }}>
            <label>Description</label>
            <p>{restaurant.description}</p>
          </div>
        )}
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1.5rem' }}>
        <h2 className="section-title">Menu Items ({menuItems.length})</h2>
        <button className="btn btn-primary btn-sm" onClick={openAddMenuItem}>+ Add Item</button>
      </div>
      <div className="card">
        {menuItems.length === 0 ? (
          <div className="empty-state">
            <p>No menu items yet.</p>
            <button className="btn btn-primary" onClick={openAddMenuItem}>Add First Item</button>
          </div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Category</th>
                <th>Price</th>
                <th>Type</th>
                <th>Available</th>
                <th>Prep Time</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {menuItems.map(item => (
                <tr key={item.id}>
                  <td>{item.name}</td>
                  <td>{item.category}</td>
                  <td>{formatCurrency(item.price)}</td>
                  <td>{item.is_vegetarian ? <span className="badge badge-veg">Veg</span> : <span className="badge badge-nonveg">Non-Veg</span>}</td>
                  <td>{item.is_available ? <span className="pill pill-green">Yes</span> : <span className="pill pill-red">No</span>}</td>
                  <td>{item.prep_time_minutes} min</td>
                  <td>
                    <div className="actions">
                      <button className="action-btn" onClick={() => openEditMenuItem(item)}>✏️</button>
                      <button className="action-btn delete" onClick={() => handleDeleteMenuItem(item.id)}>🗑️</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      {editModalOpen && (
        <div className="modal-overlay" onClick={() => setEditModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Restaurant</h2>
              <button className="modal-close" onClick={() => setEditModalOpen(false)}>&times;</button>
            </div>
            <div className="form-group">
              <label>Name</label>
              <input value={form.name || ''} onChange={e => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Phone</label>
                <input value={form.phone || ''} onChange={e => setForm({ ...form, phone: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Email</label>
                <input type="email" value={form.email || ''} onChange={e => setForm({ ...form, email: e.target.value })} />
              </div>
            </div>
            <div className="form-group">
              <label>Address</label>
              <textarea value={form.address || ''} onChange={e => setForm({ ...form, address: e.target.value })} />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Cuisine Type</label>
                <input value={form.cuisine_type || ''} onChange={e => setForm({ ...form, cuisine_type: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Commission (%)</label>
                <input type="number" min="0" max="100" value={form.commission_rate || 0} onChange={e => setForm({ ...form, commission_rate: Number(e.target.value) })} />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Status</label>
                <select value={form.status || 'pending'} onChange={e => setForm({ ...form, status: e.target.value as RestaurantStatus })}>
                  {RESTAURANT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-checkbox" style={{ marginTop: '1.5rem' }}>
                  <input type="checkbox" checked={form.is_featured || false} onChange={e => setForm({ ...form, is_featured: e.target.checked })} /> Featured
                </label>
              </div>
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setEditModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdateRestaurant} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {menuModalOpen && (
        <div className="modal-overlay" onClick={() => setMenuModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editMenuItem ? 'Edit Menu Item' : 'Add Menu Item'}</h2>
              <button className="modal-close" onClick={() => setMenuModalOpen(false)}>&times;</button>
            </div>
            <div className="form-group">
              <label className="required">Name</label>
              <input value={menuForm.name} onChange={e => setMenuForm({ ...menuForm, name: e.target.value })} />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="required">Price (₹)</label>
                <input type="number" min="0" step="0.01" value={menuForm.price} onChange={e => setMenuForm({ ...menuForm, price: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="required">Category</label>
                <input value={menuForm.category} onChange={e => setMenuForm({ ...menuForm, category: e.target.value })} />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Prep Time (min)</label>
                <input type="number" min="1" max="120" value={menuForm.prep_time_minutes || 15} onChange={e => setMenuForm({ ...menuForm, prep_time_minutes: Number(e.target.value) })} />
              </div>
              <div className="form-group" style={{ display: 'flex', gap: '1rem', paddingTop: '1.5rem' }}>
                <label className="form-checkbox"><input type="checkbox" checked={menuForm.is_vegetarian || false} onChange={e => setMenuForm({ ...menuForm, is_vegetarian: e.target.checked })} /> Vegetarian</label>
                <label className="form-checkbox"><input type="checkbox" checked={menuForm.is_available !== false} onChange={e => setMenuForm({ ...menuForm, is_available: e.target.checked })} /> Available</label>
              </div>
            </div>
            <div className="form-group">
              <label>Description</label>
              <textarea value={menuForm.description || ''} onChange={e => setMenuForm({ ...menuForm, description: e.target.value })} />
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setMenuModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmitMenuItem} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}