import { useState, useEffect } from 'react';
import { list_menu_items, create_menu_item, update_menu_item, delete_menu_item, list_restaurants } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { MenuItemResponse, MenuItemCreate, MenuItemUpdate, MenuItemListParams, RestaurantResponse } from '../types';

export default function MenuItemsPage() {
  const [items, setItems] = useState<MenuItemResponse[]>([]);
  const [restaurants, setRestaurants] = useState<RestaurantResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<MenuItemListParams>({ page: 1, page_size: 20 });
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<MenuItemResponse | null>(null);
  const [form, setForm] = useState<MenuItemCreate>({ restaurant_id: '', name: '', price: 0, category: '' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const load = async (params: MenuItemListParams) => {
    setLoading(true);
    setError(null);
    try {
      const res = await list_menu_items(params);
      setItems(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadRestaurants = async () => {
    try {
      const res = await list_restaurants({ page_size: 100 });
      setRestaurants(res.items);
    } catch (e) { /* ignore */ }
  };

  useEffect(() => { loadRestaurants(); }, []);
  useEffect(() => { load(filters); }, [filters]);

  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(null), 3000); };

  const openCreate = () => {
    setEditItem(null);
    setForm({ restaurant_id: restaurants[0]?.id || '', name: '', price: 0, category: '', is_vegetarian: false, is_available: true, prep_time_minutes: 15 });
    setModalOpen(true);
  };

  const openEdit = (item: MenuItemResponse) => {
    setEditItem(item);
    setForm({
      restaurant_id: item.restaurant_id,
      name: item.name,
      description: item.description || '',
      price: item.price,
      category: item.category,
      is_vegetarian: item.is_vegetarian,
      is_available: item.is_available,
      prep_time_minutes: item.prep_time_minutes
    });
    setModalOpen(true);
  };

  const handleSubmit = async () => {
    setSaving(true);
    try {
      if (editItem) {
        const { restaurant_id, ...updateData } = form;
        const updated = await update_menu_item(editItem.id, updateData as MenuItemUpdate);
        setItems(items.map(i => i.id === updated.id ? updated : i));
        showToast('Menu item updated');
      } else {
        const created = await create_menu_item(form);
        setItems([created, ...items]);
        showToast('Menu item created');
      }
      setModalOpen(false);
    } catch (e) {
      showToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this menu item?')) return;
    try {
      await delete_menu_item(id);
      setItems(items.filter(i => i.id !== id));
      showToast('Menu item deleted');
    } catch (e) {
      showToast((e as Error).message);
    }
  };

  const toggleAvailability = async (item: MenuItemResponse) => {
    try {
      const updated = await update_menu_item(item.id, { is_available: !item.is_available });
      setItems(items.map(i => i.id === updated.id ? updated : i));
      showToast('Availability updated');
    } catch (e) {
      showToast((e as Error).message);
    }
  };

  const formatCurrency = (val: number) => `₹${val.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`;

  const columns: Column<MenuItemResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'restaurant_name', header: 'Restaurant' },
    { key: 'category', header: 'Category' },
    { key: 'price', header: 'Price', render: v => formatCurrency(Number(v)) },
    { key: 'is_vegetarian', header: 'Type', render: v => v ? <span className="badge badge-veg">Veg</span> : <span className="badge badge-nonveg">Non-Veg</span> },
    { key: 'is_available', header: 'Available', render: (_, row) => (
      <label className="toggle">
        <input type="checkbox" checked={row.is_available} onChange={() => toggleAvailability(row)} />
        <span className="toggle-slider"></span>
      </label>
    )},
    { key: 'prep_time_minutes', header: 'Prep Time', render: v => `${v} min` },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="action-btn" onClick={() => openEdit(row)}>✏️</button>
        <button className="action-btn delete" onClick={() => handleDelete(row.id)}>🗑️</button>
      </div>
    )}
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Menu Items ({total})</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Menu Item</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label>Search</label>
          <input type="text" placeholder="Item name" value={filters.search || ''} onChange={e => setFilters({ ...filters, search: e.target.value || undefined, page: 1 })} />
        </div>
        <div className="filter-group">
          <label>Restaurant</label>
          <select value={filters.restaurant_id || ''} onChange={e => setFilters({ ...filters, restaurant_id: e.target.value || undefined, page: 1 })}>
            <option value="">All</option>
            {restaurants.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label>Category</label>
          <input type="text" placeholder="e.g. Starters" value={filters.category || ''} onChange={e => setFilters({ ...filters, category: e.target.value || undefined, page: 1 })} />
        </div>
        <div className="filter-group">
          <label>Min Price</label>
          <input type="number" min="0" value={filters.min_price || ''} onChange={e => setFilters({ ...filters, min_price: e.target.value ? Number(e.target.value) : undefined, page: 1 })} />
        </div>
        <div className="filter-group">
          <label>Max Price</label>
          <input type="number" min="0" value={filters.max_price || ''} onChange={e => setFilters({ ...filters, max_price: e.target.value ? Number(e.target.value) : undefined, page: 1 })} />
        </div>
        <div className="filter-group">
          <label className="form-checkbox"><input type="checkbox" checked={filters.is_vegetarian || false} onChange={e => setFilters({ ...filters, is_vegetarian: e.target.checked || undefined, page: 1 })} /> Vegetarian</label>
        </div>
        <div className="filter-group">
          <label className="form-checkbox"><input type="checkbox" checked={filters.is_available || false} onChange={e => setFilters({ ...filters, is_available: e.target.checked || undefined, page: 1 })} /> Available</label>
        </div>
      </div>
      {error && <div className="error">{error}</div>}
      {loading ? <div className="loading">Loading...</div> : (
        <div className="card">
          <DataTable data={items} columns={columns} keyField="id" />
          {totalPages > 1 && (
            <div className="pagination">
              <button disabled={page === 1} onClick={() => setFilters({ ...filters, page: page - 1 })}>Prev</button>
              <span>Page {page} of {totalPages}</span>
              <button disabled={page === totalPages} onClick={() => setFilters({ ...filters, page: page + 1 })}>Next</button>
            </div>
          )}
        </div>
      )}
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Menu Item' : 'Add Menu Item'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            {!editItem && (
              <div className="form-group">
                <label className="required">Restaurant</label>
                <select value={form.restaurant_id} onChange={e => setForm({ ...form, restaurant_id: e.target.value })}>
                  <option value="">Select restaurant</option>
                  {restaurants.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
                </select>
              </div>
            )}
            <div className="form-group">
              <label className="required">Name</label>
              <input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="required">Price (₹)</label>
                <input type="number" min="0" step="0.01" value={form.price} onChange={e => setForm({ ...form, price: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="required">Category</label>
                <input value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Prep Time (min)</label>
                <input type="number" min="1" max="120" value={form.prep_time_minutes || 15} onChange={e => setForm({ ...form, prep_time_minutes: Number(e.target.value) })} />
              </div>
              <div className="form-group" style={{ display: 'flex', gap: '1rem', paddingTop: '1.5rem' }}>
                <label className="form-checkbox"><input type="checkbox" checked={form.is_vegetarian || false} onChange={e => setForm({ ...form, is_vegetarian: e.target.checked })} /> Vegetarian</label>
                <label className="form-checkbox"><input type="checkbox" checked={form.is_available !== false} onChange={e => setForm({ ...form, is_available: e.target.checked })} /> Available</label>
              </div>
            </div>
            <div className="form-group">
              <label>Description</label>
              <textarea value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} />
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}