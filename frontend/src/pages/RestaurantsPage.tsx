import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_restaurants, create_restaurant, update_restaurant, delete_restaurant } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { RestaurantResponse, RestaurantCreate, RestaurantUpdate, RestaurantListParams, RestaurantStatus } from '../types';
import { RESTAURANT_STATUS_OPTIONS } from '../types';

export default function RestaurantsPage() {
  const navigate = useNavigate();
  const [items, setItems] = useState<RestaurantResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<RestaurantListParams>({ page: 1, page_size: 20 });
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<RestaurantResponse | null>(null);
  const [form, setForm] = useState<RestaurantCreate>({ name: '', address: '', phone: '', cuisine_type: '', commission_rate: 10, status: 'pending' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const load = async (params: RestaurantListParams) => {
    setLoading(true);
    setError(null);
    try {
      const res = await list_restaurants(params);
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

  useEffect(() => { load(filters); }, [filters]);

  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(null), 3000); };

  const openCreate = () => {
    setEditItem(null);
    setForm({ name: '', address: '', phone: '', cuisine_type: '', commission_rate: 10, status: 'pending' });
    setModalOpen(true);
  };

  const openEdit = (item: RestaurantResponse) => {
    setEditItem(item);
    setForm({
      name: item.name,
      description: item.description || '',
      address: item.address,
      phone: item.phone,
      email: item.email || '',
      cuisine_type: item.cuisine_type,
      fssai_license_number: item.fssai_license_number || '',
      commission_rate: item.commission_rate,
      average_prep_time_minutes: item.average_prep_time_minutes,
      is_featured: item.is_featured,
      status: item.status
    });
    setModalOpen(true);
  };

  const handleSubmit = async () => {
    setSaving(true);
    try {
      if (editItem) {
        const updated = await update_restaurant(editItem.id, form as RestaurantUpdate);
        setItems(items.map(i => i.id === updated.id ? updated : i));
        showToast('Restaurant updated');
      } else {
        const created = await create_restaurant(form);
        setItems([created, ...items]);
        showToast('Restaurant created');
      }
      setModalOpen(false);
    } catch (e) {
      showToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this restaurant?')) return;
    try {
      await delete_restaurant(id);
      setItems(items.filter(i => i.id !== id));
      showToast('Restaurant deleted');
    } catch (e) {
      showToast((e as Error).message);
    }
  };

  const handleStatusChange = async (item: RestaurantResponse, newStatus: RestaurantStatus) => {
    try {
      const updated = await update_restaurant(item.id, { status: newStatus });
      setItems(items.map(i => i.id === updated.id ? updated : i));
      showToast('Status updated');
    } catch (e) {
      showToast((e as Error).message);
    }
  };

  const statusPillClass = (s: RestaurantStatus) => {
    if (s === 'active') return 'pill pill-green';
    if (s === 'inactive') return 'pill pill-gray';
    return 'pill pill-yellow';
  };

  const formatDate = (d: string) => new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

  const columns: Column<RestaurantResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'cuisine_type', header: 'Cuisine' },
    { key: 'phone', header: 'Phone' },
    { key: 'status', header: 'Status', render: (_, row) => (
      <select className="inline-select" value={row.status} onChange={e => handleStatusChange(row, e.target.value as RestaurantStatus)}>
        {RESTAURANT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
      </select>
    )},
    { key: 'rating', header: 'Rating', render: v => v ? `${Number(v).toFixed(1)} ⭐` : '-' },
    { key: 'total_orders', header: 'Orders' },
    { key: 'commission_rate', header: 'Commission', render: v => `${v}%` },
    { key: 'created_at', header: 'Created', render: v => formatDate(String(v)) },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="action-btn" onClick={() => navigate(`/restaurants/${row.id}`)}>👁️</button>
        <button className="action-btn" onClick={() => openEdit(row)}>✏️</button>
        <button className="action-btn delete" onClick={() => handleDelete(row.id)}>🗑️</button>
      </div>
    )}
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Restaurants ({total})</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Restaurant</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label>Search</label>
          <input type="text" placeholder="Name or cuisine" value={filters.search || ''} onChange={e => setFilters({ ...filters, search: e.target.value || undefined, page: 1 })} />
        </div>
        <div className="filter-group">
          <label>Status</label>
          <select value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value as RestaurantStatus || undefined, page: 1 })}>
            <option value="">All</option>
            {RESTAURANT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label>Cuisine</label>
          <input type="text" placeholder="e.g. Italian" value={filters.cuisine_type || ''} onChange={e => setFilters({ ...filters, cuisine_type: e.target.value || undefined, page: 1 })} />
        </div>
        <div className="filter-group">
          <label className="form-checkbox"><input type="checkbox" checked={filters.is_featured || false} onChange={e => setFilters({ ...filters, is_featured: e.target.checked || undefined, page: 1 })} /> Featured</label>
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
              <h2 className="modal-title">{editItem ? 'Edit Restaurant' : 'Add Restaurant'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <div className="form-group">
              <label className="required">Name</label>
              <input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="required">Phone</label>
                <input value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Email</label>
                <input type="email" value={form.email || ''} onChange={e => setForm({ ...form, email: e.target.value })} />
              </div>
            </div>
            <div className="form-group">
              <label className="required">Address</label>
              <textarea value={form.address} onChange={e => setForm({ ...form, address: e.target.value })} />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="required">Cuisine Type</label>
                <input value={form.cuisine_type} onChange={e => setForm({ ...form, cuisine_type: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="required">Commission (%)</label>
                <input type="number" min="0" max="100" value={form.commission_rate} onChange={e => setForm({ ...form, commission_rate: Number(e.target.value) })} />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Avg Prep Time (min)</label>
                <input type="number" min="5" max="120" value={form.average_prep_time_minutes || 30} onChange={e => setForm({ ...form, average_prep_time_minutes: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label>FSSAI License</label>
                <input value={form.fssai_license_number || ''} onChange={e => setForm({ ...form, fssai_license_number: e.target.value })} />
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
                <label className="form-checkbox"><input type="checkbox" checked={form.is_featured || false} onChange={e => setForm({ ...form, is_featured: e.target.checked })} /> Featured</label>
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