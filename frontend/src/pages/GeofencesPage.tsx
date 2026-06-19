import { useEffect, useState } from 'react';
import { list_geofences, create_geofence, update_geofence, delete_geofence } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { GeofenceResponse, GeofenceCreateRequest, GeofenceUpdateRequest, GeofenceListParams } from '../types';

export default function GeofencesPage() {
  const [geofences, setGeofences] = useState<GeofenceResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<GeofenceListParams>({ page: 1, page_size: 20 });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [showModal, setShowModal] = useState(false);
  const [editGeofence, setEditGeofence] = useState<GeofenceResponse | null>(null);
  const [form, setForm] = useState<GeofenceCreateRequest>({ name: '', latitude: 0, longitude: 0, radius_meters: 75, is_active: true });
  const [editForm, setEditForm] = useState<GeofenceUpdateRequest>({});
  const [submitting, setSubmitting] = useState(false);
  const [toggleLoading, setToggleLoading] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const loadData = async (params: GeofenceListParams) => {
    setLoading(true);
    try {
      const res = await list_geofences(params);
      setGeofences(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) {
      setToast((e as Error).message);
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

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await create_geofence(form);
      setToast('Geofence created successfully');
      setShowModal(false);
      setForm({ name: '', latitude: 0, longitude: 0, radius_meters: 75, is_active: true });
      loadData(filters);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editGeofence) return;
    setSubmitting(true);
    try {
      await update_geofence(editGeofence.id, editForm);
      setToast('Geofence updated successfully');
      setEditGeofence(null);
      loadData(filters);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this geofence?')) return;
    try {
      await delete_geofence(id);
      setToast('Geofence deleted successfully');
      loadData(filters);
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleToggleActive = async (geofence: GeofenceResponse) => {
    setToggleLoading(geofence.id);
    try {
      await update_geofence(geofence.id, { is_active: !geofence.is_active });
      setToast(`Geofence ${!geofence.is_active ? 'activated' : 'deactivated'}`);
      loadData(filters);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setToggleLoading(null);
    }
  };

  const openEdit = (geofence: GeofenceResponse) => {
    setEditGeofence(geofence);
    setEditForm({
      name: geofence.name,
      description: geofence.description,
      latitude: geofence.latitude,
      longitude: geofence.longitude,
      radius_meters: geofence.radius_meters,
      is_active: geofence.is_active
    });
  };

  const columns: Column<GeofenceResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'latitude', header: 'Coordinates', render: (_, row) => `${row.latitude.toFixed(4)}, ${row.longitude.toFixed(4)}` },
    { key: 'radius_meters', header: 'Radius', render: v => `${v}m` },
    {
      key: 'is_active', header: 'Status', render: (v, row) => (
        <button
          className={`toggle-btn ${v ? 'active' : 'inactive'}`}
          onClick={() => handleToggleActive(row)}
          disabled={toggleLoading === row.id}
          title={v ? 'Click to deactivate' : 'Click to activate'}
        />
      )
    },
    { key: 'session_count', header: 'Sessions' },
    {
      key: 'id', header: 'Actions', render: (_, row) => (
        <div className="actions-cell">
          <button className="icon-btn" onClick={() => openEdit(row)} title="Edit">✏️</button>
          <button className="icon-btn danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Geofences</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ New Geofence</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="filter-select"
            value={filters.is_active === undefined ? '' : String(filters.is_active)}
            onChange={e => {
              const val = e.target.value;
              setFilters(f => ({
                ...f,
                is_active: val === '' ? undefined : val === 'true',
                page: 1
              }));
            }}
          >
            <option value="">All</option>
            <option value="true">Active</option>
            <option value="false">Inactive</option>
          </select>
        </div>
      </div>
      <DataTable data={geofences} columns={columns} loading={loading} emptyMessage="No geofences found." />
      <div className="pagination">
        <span className="pagination-info">Showing {geofences.length} of {total} geofences</span>
        <div className="pagination-controls">
          <button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Previous</button>
          <span style={{ padding: '0 0.5rem', fontSize: '0.875rem' }}>Page {filters.page} of {totalPages}</span>
          <button className="btn btn-secondary btn-sm" disabled={filters.page === totalPages} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
        </div>
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create Geofence</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name <span className="required">*</span></label>
                  <input type="text" className="form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value || null })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Latitude <span className="required">*</span></label>
                  <input type="number" step="any" className="form-input" value={form.latitude} onChange={e => setForm({ ...form, latitude: parseFloat(e.target.value) || 0 })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Longitude <span className="required">*</span></label>
                  <input type="number" step="any" className="form-input" value={form.longitude} onChange={e => setForm({ ...form, longitude: parseFloat(e.target.value) || 0 })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Radius (meters)</label>
                  <input type="number" className="form-input" value={form.radius_meters || 75} onChange={e => setForm({ ...form, radius_meters: Number(e.target.value) })} min={10} max={1000} />
                </div>
                <div className="form-group">
                  <label className="form-checkbox">
                    <input type="checkbox" checked={form.is_active !== false} onChange={e => setForm({ ...form, is_active: e.target.checked })} />
                    <span>Active</span>
                  </label>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Creating...' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {editGeofence && (
        <div className="modal-overlay" onClick={() => setEditGeofence(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Geofence</h2>
              <button className="modal-close" onClick={() => setEditGeofence(null)}>&times;</button>
            </div>
            <form onSubmit={handleUpdate}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name</label>
                  <input type="text" className="form-input" value={editForm.name || ''} onChange={e => setEditForm({ ...editForm, name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={editForm.description || ''} onChange={e => setEditForm({ ...editForm, description: e.target.value || null })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Latitude</label>
                  <input type="number" step="any" className="form-input" value={editForm.latitude ?? ''} onChange={e => setEditForm({ ...editForm, latitude: parseFloat(e.target.value) || 0 })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Longitude</label>
                  <input type="number" step="any" className="form-input" value={editForm.longitude ?? ''} onChange={e => setEditForm({ ...editForm, longitude: parseFloat(e.target.value) || 0 })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Radius (meters)</label>
                  <input type="number" className="form-input" value={editForm.radius_meters ?? ''} onChange={e => setEditForm({ ...editForm, radius_meters: Number(e.target.value) })} min={10} max={1000} />
                </div>
                <div className="form-group">
                  <label className="form-checkbox">
                    <input type="checkbox" checked={editForm.is_active !== false} onChange={e => setEditForm({ ...editForm, is_active: e.target.checked })} />
                    <span>Active</span>
                  </label>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setEditGeofence(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}