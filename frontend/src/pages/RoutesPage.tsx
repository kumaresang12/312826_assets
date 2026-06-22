import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_routes, create_route, update_route, delete_route } from '../api-client';
import type { RouteResponse, RouteCreate, RouteUpdate, RouteListParams, RouteStatus } from '../types';
import { ROUTE_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function RoutesPage() {
  const navigate = useNavigate();
  const [routes, setRoutes] = useState<RouteResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<RouteListParams>({ page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<RouteResponse | null>(null);
  const [form, setForm] = useState<RouteCreate>({ name: '', scheduled_date: '', status: 'planned' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const loadData = async () => {
    setLoading(true);
    try {
      const data = await list_routes(filters);
      setRoutes(data.items);
      setTotal(data.total);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const openCreate = () => { setEditItem(null); setForm({ name: '', scheduled_date: '', status: 'planned' }); setShowModal(true); };
  const openEdit = (item: RouteResponse) => { setEditItem(item); setForm({ name: item.name, scheduled_date: item.scheduled_date, total_distance_km: item.total_distance_km, estimated_duration_minutes: item.estimated_duration_minutes, status: item.status }); setShowModal(true); };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editItem) {
        const updated = await update_route(editItem.id, form as RouteUpdate);
        setRoutes(routes.map(r => r.id === updated.id ? updated : r));
        setToast('Route updated');
      } else {
        const created = await create_route(form);
        setRoutes([...routes, created]);
        setTotal(total + 1);
        setToast('Route created');
      }
      setShowModal(false);
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this route?')) return;
    try {
      await delete_route(id);
      setRoutes(routes.filter(r => r.id !== id));
      setTotal(total - 1);
      setToast('Route deleted');
    } catch (e) { setToast((e as Error).message); }
  };
  const columns: Column<RouteResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'scheduled_date', header: 'Date' },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill pill-${v}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'stores_count', header: 'Stores' },
    { key: 'completed_visits', header: 'Completed' },
    { key: 'total_distance_km', header: 'Distance (km)', render: (v) => v ? Number(v).toFixed(1) : '-' },
    { key: 'estimated_duration_minutes', header: 'Duration (min)' },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Routes</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Route</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="select" value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value as RouteStatus || undefined, page: 1 })}>
            <option value="">All</option>
            {ROUTE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Date</label>
          <input type="date" className="input" value={filters.date || ''} onChange={e => setFilters({ ...filters, date: e.target.value || undefined, page: 1 })} />
        </div>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : (
          <>
            <DataTable
              data={routes}
              columns={columns}
              actions={(row) => (
                <>
                  <button className="icon-btn" onClick={() => navigate(`/routes/${row.id}`)} title="View">👁️</button>
                  <button className="icon-btn" onClick={() => openEdit(row)} title="Edit">✏️</button>
                  <button className="icon-btn danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
                </>
              )}
              emptyMessage="No routes found. Create your first route!"
            />
            <div className="pagination">
              <span className="pagination-info">Showing {routes.length} of {total}</span>
              <div className="pagination-buttons">
                <button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Previous</button>
                <button className="btn btn-secondary btn-sm" disabled={routes.length < (filters.page_size || 20)} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Route' : 'Create Route'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Name</label>
                  <input className="input form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required maxLength={100} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Scheduled Date</label>
                  <input type="date" className="input form-input" value={form.scheduled_date} onChange={e => setForm({ ...form, scheduled_date: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Total Distance (km)</label>
                  <input type="number" step="0.1" min="0" className="input form-input" value={form.total_distance_km || ''} onChange={e => setForm({ ...form, total_distance_km: e.target.value ? Number(e.target.value) : undefined })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Estimated Duration (min)</label>
                  <input type="number" min="0" className="input form-input" value={form.estimated_duration_minutes || ''} onChange={e => setForm({ ...form, estimated_duration_minutes: e.target.value ? Number(e.target.value) : undefined })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="select form-input" value={form.status || 'planned'} onChange={e => setForm({ ...form, status: e.target.value as RouteStatus })}>
                    {ROUTE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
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