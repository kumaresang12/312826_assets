import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_restaurants, create_restaurant, update_restaurant, delete_restaurant } from '../api-client';
import type { RestaurantResponse, RestaurantCreate, RestaurantUpdate, RestaurantListParams } from '../types';
import { CUISINE_OPTIONS, PRICE_RANGE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function RestaurantsPage() {
  const navigate = useNavigate();
  const [restaurants, setRestaurants] = useState<RestaurantResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<RestaurantListParams>({});
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<RestaurantResponse | null>(null);
  const [form, setForm] = useState<RestaurantCreate>({ name: '', cuisine: 'american', address: '', phone: '', price_range: '$' });
  const [submitting, setSubmitting] = useState(false);
  const loadData = async (params: RestaurantListParams) => {
    setLoading(true);
    try {
      const res = await list_restaurants(params);
      setRestaurants(res.items);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const openCreate = () => {
    setEditItem(null);
    setForm({ name: '', cuisine: 'american', address: '', phone: '', price_range: '$' });
    setModalOpen(true);
  };
  const openEdit = (r: RestaurantResponse) => {
    setEditItem(r);
    setForm({ name: r.name, cuisine: r.cuisine, address: r.address, phone: r.phone, price_range: r.price_range, avg_delivery_time_minutes: r.avg_delivery_time_minutes, temperature_guaranteed: r.temperature_guaranteed, is_active: r.is_active });
    setModalOpen(true);
  };
  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      if (editItem) {
        const updated = await update_restaurant(editItem.id, form as RestaurantUpdate);
        setRestaurants(prev => prev.map(r => r.id === updated.id ? updated : r));
        setToast('Restaurant updated');
      } else {
        const created = await create_restaurant(form);
        setRestaurants(prev => [...prev, created]);
        setToast('Restaurant created');
      }
      setModalOpen(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this restaurant?')) return;
    try {
      await delete_restaurant(id);
      setRestaurants(prev => prev.filter(r => r.id !== id));
      setToast('Restaurant deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const toggleActive = async (r: RestaurantResponse) => {
    try {
      const updated = await update_restaurant(r.id, { is_active: !r.is_active });
      setRestaurants(prev => prev.map(x => x.id === updated.id ? updated : x));
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const clearFilters = () => setFilters({});
  const columns: Column<RestaurantResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'cuisine', header: 'Cuisine', render: v => String(v).charAt(0).toUpperCase() + String(v).slice(1) },
    { key: 'price_range', header: 'Price' },
    { key: 'rating', header: 'Rating', render: v => `⭐ ${Number(v).toFixed(1)}` },
    { key: 'avg_delivery_time_minutes', header: 'Delivery Time', render: v => `${v} min` },
    { key: 'temperature_guaranteed', header: 'Temp Guarantee', render: v => v ? <span className="badge badge-temp">🌡️ Guaranteed</span> : '—' },
    { key: 'is_active', header: 'Active', render: (_, row) => <div className={`toggle ${row.is_active ? 'active' : ''}`} onClick={e => { e.stopPropagation(); toggleActive(row); }} /> }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Restaurants</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Restaurant</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input className="filter-input" placeholder="Name or cuisine..." value={filters.search || ''} onChange={e => setFilters(f => ({ ...f, search: e.target.value }))} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Cuisine</label>
          <select className="filter-select" value={filters.cuisine || ''} onChange={e => setFilters(f => ({ ...f, cuisine: e.target.value as typeof filters.cuisine || undefined }))}>
            <option value="">All</option>
            {CUISINE_OPTIONS.map(c => <option key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Price</label>
          <select className="filter-select" value={filters.price_range || ''} onChange={e => setFilters(f => ({ ...f, price_range: e.target.value as typeof filters.price_range || undefined }))}>
            <option value="">All</option>
            {PRICE_RANGE_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Temp Guarantee</label>
          <input type="checkbox" checked={filters.temperature_guaranteed === true} onChange={e => setFilters(f => ({ ...f, temperature_guaranteed: e.target.checked ? true : undefined }))} />
        </div>
        <button className="btn btn-secondary btn-sm" onClick={clearFilters}>Clear</button>
      </div>
      {loading ? <div className="loading">Loading...</div> : error ? <div className="empty-state"><p>{error}</p></div> : (
        <DataTable<RestaurantResponse>
          data={restaurants}
          columns={columns}
          onRowClick={r => navigate(`/restaurants/${r.id}`)}
          actions={r => (
            <div className="actions">
              <button className="icon-btn" onClick={() => navigate(`/restaurants/${r.id}`)}>👁️</button>
              <button className="icon-btn" onClick={() => openEdit(r)}>✏️</button>
              <button className="icon-btn" onClick={() => handleDelete(r.id)}>🗑️</button>
            </div>
          )}
        />
      )}
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Restaurant' : 'Add Restaurant'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Name</label><input className="form-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label required">Cuisine</label><select className="form-select" value={form.cuisine} onChange={e => setForm(f => ({ ...f, cuisine: e.target.value as typeof form.cuisine }))}>{CUISINE_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}</select></div>
              <div className="form-group"><label className="form-label required">Address</label><input className="form-input" value={form.address} onChange={e => setForm(f => ({ ...f, address: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label required">Phone</label><input className="form-input" value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label required">Price Range</label><select className="form-select" value={form.price_range} onChange={e => setForm(f => ({ ...f, price_range: e.target.value as typeof form.price_range }))}>{PRICE_RANGE_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Avg Delivery Time (min)</label><input type="number" className="form-input" value={form.avg_delivery_time_minutes || ''} onChange={e => setForm(f => ({ ...f, avg_delivery_time_minutes: e.target.value ? Number(e.target.value) : undefined }))} /></div>
              <div className="form-group"><label className="form-checkbox"><input type="checkbox" checked={form.temperature_guaranteed || false} onChange={e => setForm(f => ({ ...f, temperature_guaranteed: e.target.checked }))} />Temperature Guaranteed</label></div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}