import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_restaurants, create_restaurant, update_restaurant, delete_restaurant } from '../api-client';
import type { RestaurantResponse, RestaurantCreate, RestaurantUpdate, RestaurantListParams } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function RestaurantsPage() {
  const navigate = useNavigate();
  const [restaurants, setRestaurants] = useState<RestaurantResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<RestaurantListParams>({});
  const [showModal, setShowModal] = useState(false);
  const [editingItem, setEditingItem] = useState<RestaurantResponse | null>(null);
  const [form, setForm] = useState<RestaurantCreate>({ name: '', cuisine_type: '', address: '', phone: '' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const loadData = async (params: RestaurantListParams) => {
    setLoading(true);
    try {
      const res = await list_restaurants({ ...params, page, page_size: 20 });
      setRestaurants(res.items);
      setTotalPages(res.total_pages);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(filters); }, [filters, page]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const handleSearchChange = (value: string) => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setPage(1);
      setFilters(f => ({ ...f, search: value || undefined }));
    }, 300);
    setDebounceTimer(timer);
  };

  const handleFilterChange = (key: keyof RestaurantListParams, value: string) => {
    setPage(1);
    if (key === 'is_lunch_express') {
      setFilters(f => ({ ...f, [key]: value === '' ? undefined : value === 'true' }));
    } else if (key === 'min_rating') {
      setFilters(f => ({ ...f, [key]: value === '' ? undefined : Number(value) }));
    } else {
      setFilters(f => ({ ...f, [key]: value || undefined }));
    }
  };

  const openCreateModal = () => {
    setEditingItem(null);
    setForm({ name: '', cuisine_type: '', address: '', phone: '' });
    setShowModal(true);
  };

  const openEditModal = (item: RestaurantResponse) => {
    setEditingItem(item);
    setForm({
      name: item.name,
      cuisine_type: item.cuisine_type,
      address: item.address,
      phone: item.phone,
      description: item.description,
      is_lunch_express: item.is_lunch_express,
      avg_prep_time: item.avg_prep_time,
      commission_rate: item.commission_rate
    });
    setShowModal(true);
  };

  const handleSubmit = async () => {
    setSaving(true);
    try {
      if (editingItem) {
        const updated = await update_restaurant(editingItem.id, form as RestaurantUpdate);
        setRestaurants(r => r.map(x => x.id === updated.id ? updated : x));
        setToast('Restaurant updated');
      } else {
        const created = await create_restaurant(form);
        setRestaurants(r => [...r, created]);
        setToast('Restaurant created');
      }
      setShowModal(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this restaurant?')) return;
    try {
      await delete_restaurant(id);
      setRestaurants(r => r.filter(x => x.id !== id));
      setToast('Restaurant deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const columns: Column<RestaurantResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'cuisine_type', header: 'Cuisine' },
    { key: 'avg_prep_time', header: 'Prep Time', render: v => v ? `${v} min` : '-' },
    { key: 'rating', header: 'Rating', render: v => v ? `⭐ ${Number(v).toFixed(1)}` : '-' },
    { key: 'is_lunch_express', header: 'Express', render: v => v ? <span className="badge badge-express">Express</span> : '-' },
    { key: 'phone', header: 'Phone' },
    {
      key: 'id', header: 'Actions', render: (_, row) => (
        <div className="actions">
          <button className="btn btn-ghost btn-sm" onClick={() => navigate(`/restaurants/${row.id}`)}>View</button>
          <button className="btn btn-ghost btn-sm btn-icon" onClick={() => openEditModal(row)}>✏️</button>
          <button className="btn btn-ghost btn-sm btn-icon" onClick={() => handleDelete(row.id)}>🗑️</button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Restaurants</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Add Restaurant</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input className="input" placeholder="Search..." onChange={e => handleSearchChange(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Cuisine</label>
          <input className="input" placeholder="Cuisine type" onChange={e => handleFilterChange('cuisine_type', e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Express</label>
          <select className="select" onChange={e => handleFilterChange('is_lunch_express', e.target.value)}>
            <option value="">All</option>
            <option value="true">Yes</option>
            <option value="false">No</option>
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Min Rating</label>
          <input className="input input-sm" type="number" min="0" max="5" step="0.5" placeholder="0-5" onChange={e => handleFilterChange('min_rating', e.target.value)} />
        </div>
      </div>
      <div className="card">
        <DataTable data={restaurants} columns={columns} loading={loading} emptyMessage="No restaurants found" />
        {totalPages > 1 && (
          <div className="pagination">
            <span className="pagination-info">Page {page} of {totalPages}</span>
            <div className="pagination-buttons">
              <button className="btn btn-secondary btn-sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Prev</button>
              <button className="btn btn-secondary btn-sm" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
            </div>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingItem ? 'Edit Restaurant' : 'Add Restaurant'}</h2>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name <span className="required">*</span></label>
                <input className="form-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Cuisine Type <span className="required">*</span></label>
                <input className="form-input" value={form.cuisine_type} onChange={e => setForm(f => ({ ...f, cuisine_type: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Address <span className="required">*</span></label>
                <input className="form-input" value={form.address} onChange={e => setForm(f => ({ ...f, address: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Phone <span className="required">*</span></label>
                <input className="form-input" value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Avg Prep Time (min)</label>
                <input className="form-input" type="number" value={form.avg_prep_time || ''} onChange={e => setForm(f => ({ ...f, avg_prep_time: e.target.value ? Number(e.target.value) : undefined }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Commission Rate (%)</label>
                <input className="form-input" type="number" value={form.commission_rate || ''} onChange={e => setForm(f => ({ ...f, commission_rate: e.target.value ? Number(e.target.value) : undefined }))} />
              </div>
              <div className="form-group">
                <label className="form-checkbox">
                  <input type="checkbox" checked={form.is_lunch_express || false} onChange={e => setForm(f => ({ ...f, is_lunch_express: e.target.checked }))} />
                  <span>Lunch Express</span>
                </label>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving || !form.name || !form.cuisine_type || !form.address || !form.phone}>
                {saving ? 'Saving...' : editingItem ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}