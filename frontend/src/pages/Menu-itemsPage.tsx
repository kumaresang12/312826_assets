import React, { useState, useEffect } from 'react';
import { list_menu_items, create_menu_item, update_menu_item, delete_menu_item, list_restaurants } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { MenuItemResponse, MenuItemCreate, MenuItemUpdate, MenuItemsListParams, RestaurantResponse } from '../types';
import { MENU_CATEGORY_OPTIONS } from '../types';
export default function MenuItemsPage() {
  const [items, setItems] = useState<MenuItemResponse[]>([]);
  const [restaurants, setRestaurants] = useState<RestaurantResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<MenuItemsListParams>({ page: 1, page_size: 20 });
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<MenuItemResponse | null>(null);
  const [formData, setFormData] = useState<MenuItemCreate>({
    restaurant_id: '', name: '', price: 0, category: 'main'
  });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const loadData = async (params: MenuItemsListParams) => {
    setLoading(true);
    setError(null);
    try {
      const [menuRes, restRes] = await Promise.all([
        list_menu_items(params),
        list_restaurants({ page_size: 100 })
      ]);
      setItems(menuRes.items);
      setTotal(menuRes.total);
      setRestaurants(restRes.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData(filters);
  }, [filters]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const openCreate = () => {
    setEditItem(null);
    setFormData({ restaurant_id: restaurants[0]?.id || '', name: '', price: 0, category: 'main' });
    setModalOpen(true);
  };
  const openEdit = (item: MenuItemResponse) => {
    setEditItem(item);
    setFormData({
      restaurant_id: item.restaurant_id,
      name: item.name,
      description: item.description || undefined,
      price: item.price,
      category: item.category,
      is_vegetarian: item.is_vegetarian,
      is_available: item.is_available,
      prep_time_minutes: item.prep_time_minutes || undefined
    });
    setModalOpen(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editItem) {
        const { restaurant_id, ...updateData } = formData;
        const updated = await update_menu_item(editItem.id, updateData as MenuItemUpdate);
        setItems(prev => prev.map(i => i.id === updated.id ? updated : i));
        setToast('Menu item updated');
      } else {
        const created = await create_menu_item(formData);
        setItems(prev => [created, ...prev]);
        setToast('Menu item created');
      }
      setModalOpen(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this menu item?')) return;
    try {
      await delete_menu_item(id);
      setItems(prev => prev.filter(i => i.id !== id));
      setToast('Menu item deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const toggleAvailability = async (item: MenuItemResponse) => {
    try {
      const updated = await update_menu_item(item.id, { is_available: !item.is_available });
      setItems(prev => prev.map(i => i.id === updated.id ? updated : i));
      setToast('Availability updated');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const formatCurrency = (n: number) => `₹${n.toFixed(2)}`;
  const columns: Column<MenuItemResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'restaurant_name', header: 'Restaurant' },
    { key: 'category', header: 'Category', render: v => <span className="pill pill-blue">{v}</span> },
    { key: 'price', header: 'Price', render: v => formatCurrency(v as number) },
    { key: 'is_vegetarian', header: 'Veg', render: v => v ? '🥬' : '🍖' },
    {
      key: 'is_available', header: 'Available', render: (v, row) => (
        <div className={`toggle ${v ? 'active' : ''}`} onClick={e => { e.stopPropagation(); toggleAvailability(row); }}></div>
      )
    },
    { key: 'prep_time_minutes', header: 'Prep Time', render: v => v ? `${v} min` : '—' },
    {
      key: 'id', header: 'Actions', render: (_, row) => (
        <div className="actions" onClick={e => e.stopPropagation()}>
          <button className="btn-icon" onClick={() => openEdit(row)}>✏️</button>
          <button className="btn-icon" onClick={() => handleDelete(row.id)}>🗑️</button>
        </div>
      )
    }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Menu Items</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Menu Item</button>
      </div>
      <div className="filters-bar">
        <input
          type="text"
          className="input"
          placeholder="Search..."
          value={filters.search || ''}
          onChange={e => setFilters({ ...filters, search: e.target.value, page: 1 })}
        />
        <select
          className="select"
          value={filters.restaurant_id || ''}
          onChange={e => setFilters({ ...filters, restaurant_id: e.target.value || undefined, page: 1 })}
        >
          <option value="">All Restaurants</option>
          {restaurants.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
        </select>
        <select
          className="select"
          value={filters.category || ''}
          onChange={e => setFilters({ ...filters, category: e.target.value as MenuItemsListParams['category'] || undefined, page: 1 })}
        >
          <option value="">All Categories</option>
          {MENU_CATEGORY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
        <button className="btn btn-secondary" onClick={() => loadData(filters)}>🔄</button>
      </div>
      <div className="card">
        <div className="card-body">
          {loading ? (
            <div className="loading"><div className="spinner"></div>Loading...</div>
          ) : error ? (
            <div className="error">{error}</div>
          ) : (
            <>
              <DataTable data={items} columns={columns} keyField="id" />
              <div className="pagination">
                <span className="pagination-info">Showing {items.length} of {total}</span>
                <div className="pagination-buttons">
                  <button className="btn btn-secondary btn-sm" disabled={(filters.page || 1) <= 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Previous</button>
                  <button className="btn btn-secondary btn-sm" disabled={items.length < (filters.page_size || 20)} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Menu Item' : 'Add Menu Item'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                {!editItem && (
                  <div className="form-group">
                    <label className="form-label">Restaurant <span>*</span></label>
                    <select className="form-select" required value={formData.restaurant_id} onChange={e => setFormData({ ...formData, restaurant_id: e.target.value })}>
                      <option value="">Select restaurant</option>
                      {restaurants.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
                    </select>
                  </div>
                )}
                <div className="form-group">
                  <label className="form-label">Name <span>*</span></label>
                  <input className="form-input" required value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={formData.description || ''} onChange={e => setFormData({ ...formData, description: e.target.value || undefined })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Price <span>*</span></label>
                  <input className="form-input" type="number" required min={0} step={0.01} value={formData.price} onChange={e => setFormData({ ...formData, price: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Category <span>*</span></label>
                  <select className="form-select" required value={formData.category} onChange={e => setFormData({ ...formData, category: e.target.value as MenuItemCreate['category'] })}>
                    {MENU_CATEGORY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-checkbox">
                    <input type="checkbox" checked={formData.is_vegetarian || false} onChange={e => setFormData({ ...formData, is_vegetarian: e.target.checked })} />
                    Vegetarian
                  </label>
                </div>
                <div className="form-group">
                  <label className="form-checkbox">
                    <input type="checkbox" checked={formData.is_available !== false} onChange={e => setFormData({ ...formData, is_available: e.target.checked })} />
                    Available
                  </label>
                </div>
                <div className="form-group">
                  <label className="form-label">Prep Time (minutes)</label>
                  <input className="form-input" type="number" min={1} max={60} value={formData.prep_time_minutes || ''} onChange={e => setFormData({ ...formData, prep_time_minutes: e.target.value ? Number(e.target.value) : undefined })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}