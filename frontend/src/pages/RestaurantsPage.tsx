import React, { useState, useEffect } from 'react';
import { list_restaurants, create_restaurant, update_restaurant, delete_restaurant } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { RestaurantResponse, RestaurantCreate, RestaurantUpdate, RestaurantsListParams } from '../types';
import { CUISINE_TYPE_OPTIONS, RESTAURANT_STATUS_OPTIONS } from '../types';
export default function RestaurantsPage() {
  const [restaurants, setRestaurants] = useState<RestaurantResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<RestaurantsListParams>({ page: 1, page_size: 20 });
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<RestaurantResponse | null>(null);
  const [formData, setFormData] = useState<RestaurantCreate>({
    name: '', cuisine_type: 'indian', address: '', phone: '', prep_time_minutes: 30
  });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const loadData = async (params: RestaurantsListParams) => {
    setLoading(true);
    setError(null);
    try {
      const res = await list_restaurants(params);
      setRestaurants(res.items);
      setTotal(res.total);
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
    setFormData({ name: '', cuisine_type: 'indian', address: '', phone: '', prep_time_minutes: 30 });
    setModalOpen(true);
  };
  const openEdit = (r: RestaurantResponse) => {
    setEditItem(r);
    setFormData({
      name: r.name,
      cuisine_type: r.cuisine_type,
      address: r.address,
      phone: r.phone,
      email: r.email || undefined,
      prep_time_minutes: r.prep_time_minutes,
      commission_rate: r.commission_rate || undefined,
      status: r.status
    });
    setModalOpen(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editItem) {
        const updated = await update_restaurant(editItem.id, formData as RestaurantUpdate);
        setRestaurants(prev => prev.map(r => r.id === updated.id ? updated : r));
        setToast('Restaurant updated');
      } else {
        const created = await create_restaurant(formData);
        setRestaurants(prev => [created, ...prev]);
        setToast('Restaurant created');
      }
      setModalOpen(false);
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
      setRestaurants(prev => prev.filter(r => r.id !== id));
      setToast('Restaurant deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleStatusChange = async (r: RestaurantResponse, status: RestaurantResponse['status']) => {
    try {
      const updated = await update_restaurant(r.id, { status });
      setRestaurants(prev => prev.map(item => item.id === updated.id ? updated : item));
      setToast('Status updated');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const statusPillClass = (status: string) => {
    switch (status) {
      case 'active': return 'pill-green';
      case 'inactive': return 'pill-gray';
      case 'pending': return 'pill-yellow';
      default: return 'pill-gray';
    }
  };
  const columns: Column<RestaurantResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'cuisine_type', header: 'Cuisine', render: v => <span className="pill pill-blue">{v}</span> },
    { key: 'address', header: 'Address' },
    { key: 'phone', header: 'Phone' },
    { key: 'prep_time_minutes', header: 'Prep Time', render: v => `${v} min` },
    { key: 'rating', header: 'Rating', render: v => `⭐ ${(v as number).toFixed(1)}` },
    {
      key: 'status', header: 'Status', render: (v, row) => (
        <select
          className="inline-select"
          value={v as string}
          onClick={e => e.stopPropagation()}
          onChange={e => handleStatusChange(row, e.target.value as RestaurantResponse['status'])}
        >
          {RESTAURANT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      )
    },
    { key: 'total_orders', header: 'Orders' },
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
        <h1 className="page-title">Restaurants</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Restaurant</button>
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
          value={filters.cuisine_type || ''}
          onChange={e => setFilters({ ...filters, cuisine_type: e.target.value as RestaurantsListParams['cuisine_type'] || undefined, page: 1 })}
        >
          <option value="">All Cuisines</option>
          {CUISINE_TYPE_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
        <select
          className="select"
          value={filters.status || ''}
          onChange={e => setFilters({ ...filters, status: e.target.value as RestaurantsListParams['status'] || undefined, page: 1 })}
        >
          <option value="">All Status</option>
          {RESTAURANT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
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
              <DataTable data={restaurants} columns={columns} keyField="id" />
              <div className="pagination">
                <span className="pagination-info">Showing {restaurants.length} of {total}</span>
                <div className="pagination-buttons">
                  <button
                    className="btn btn-secondary btn-sm"
                    disabled={(filters.page || 1) <= 1}
                    onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}
                  >Previous</button>
                  <button
                    className="btn btn-secondary btn-sm"
                    disabled={restaurants.length < (filters.page_size || 20)}
                    onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}
                  >Next</button>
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
              <h2 className="modal-title">{editItem ? 'Edit Restaurant' : 'Add Restaurant'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name <span>*</span></label>
                  <input className="form-input" required value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Cuisine Type <span>*</span></label>
                  <select className="form-select" required value={formData.cuisine_type} onChange={e => setFormData({ ...formData, cuisine_type: e.target.value as RestaurantCreate['cuisine_type'] })}>
                    {CUISINE_TYPE_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Address <span>*</span></label>
                  <input className="form-input" required value={formData.address} onChange={e => setFormData({ ...formData, address: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone <span>*</span></label>
                  <input className="form-input" required value={formData.phone} onChange={e => setFormData({ ...formData, phone: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input className="form-input" type="email" value={formData.email || ''} onChange={e => setFormData({ ...formData, email: e.target.value || undefined })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Prep Time (minutes) <span>*</span></label>
                  <input className="form-input" type="number" required min={5} max={60} value={formData.prep_time_minutes} onChange={e => setFormData({ ...formData, prep_time_minutes: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Commission Rate (%)</label>
                  <input className="form-input" type="number" min={0} max={100} step={0.1} value={formData.commission_rate || ''} onChange={e => setFormData({ ...formData, commission_rate: e.target.value ? Number(e.target.value) : undefined })} />
                </div>
                {editItem && (
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select className="form-select" value={formData.status || 'pending'} onChange={e => setFormData({ ...formData, status: e.target.value as RestaurantCreate['status'] })}>
                      {RESTAURANT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                )}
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