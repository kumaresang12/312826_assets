import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { list_vehicles, create_vehicle, update_vehicle, delete_vehicle } from '../api-client';
import type { VehicleResponse, VehicleCreate, VehicleUpdate, VehicleListParams } from '../types';
import { VEHICLE_TYPE_OPTIONS, VEHICLE_STATUS_OPTIONS } from '../types';
export default function VehiclesPage() {
  const [vehicles, setVehicles] = useState<VehicleResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<VehicleListParams>({});
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<VehicleResponse | null>(null);
  const [form, setForm] = useState<VehicleCreate>({ license_plate: '', type: 'sedan', make: '', model: '', year: new Date().getFullYear(), capacity: 4 });
  const [submitting, setSubmitting] = useState(false);
  const loadData = async (p: VehicleListParams = {}) => {
    setLoading(true);
    try {
      const res = await list_vehicles(p);
      setVehicles(res.items);
      setError(null);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(null), 3000); };
  const openCreate = () => { setEditItem(null); setForm({ license_plate: '', type: 'sedan', make: '', model: '', year: new Date().getFullYear(), capacity: 4 }); setShowModal(true); };
  const openEdit = (v: VehicleResponse) => { setEditItem(v); setForm({ license_plate: v.license_plate, type: v.type, make: v.make, model: v.model, year: v.year, color: v.color || undefined, capacity: v.capacity }); setShowModal(true); };
  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      if (editItem) {
        const upd: VehicleUpdate = { ...form };
        await update_vehicle(editItem.id, upd);
        showToast('Vehicle updated');
      } else {
        await create_vehicle(form);
        showToast('Vehicle created');
      }
      setShowModal(false);
      loadData(filters);
    } catch (e) { showToast((e as Error).message); }
    finally { setSubmitting(false); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this vehicle?')) return;
    try { await delete_vehicle(id); showToast('Vehicle deleted'); loadData(filters); }
    catch (e) { showToast((e as Error).message); }
  };
  const columns: Column<VehicleResponse>[] = [
    { key: 'license_plate', header: 'License Plate' },
    { key: 'type', header: 'Type', render: v => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'make', header: 'Make' },
    { key: 'model', header: 'Model' },
    { key: 'year', header: 'Year' },
    { key: 'status', header: 'Status', render: v => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'assigned_driver_name', header: 'Driver', render: v => v || '-' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="icon-btn" onClick={(e) => { e.stopPropagation(); openEdit(row); }} title="Edit">✏️</button>
        <button className="icon-btn danger" onClick={(e) => { e.stopPropagation(); handleDelete(row.id); }} title="Delete">🗑️</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Vehicles</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Vehicle</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Type</label>
          <select className="filter-select" value={filters.type || ''} onChange={e => setFilters({ ...filters, type: e.target.value || undefined })}>
            <option value="">All</option>
            {VEHICLE_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value || undefined })}>
            <option value="">All</option>
            {VEHICLE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input type="text" className="filter-input" placeholder="License plate" value={filters.search || ''} onChange={e => setFilters({ ...filters, search: e.target.value || undefined })} />
        </div>
      </div>
      {loading && <div className="loading">Loading...</div>}
      {error && <div className="empty-state"><div className="empty-state-title">Error: {error}</div></div>}
      {!loading && !error && vehicles.length === 0 && <div className="empty-state"><div className="empty-state-title">No vehicles found</div><button className="btn btn-primary" onClick={openCreate}>Add your first vehicle</button></div>}
      {!loading && !error && vehicles.length > 0 && <DataTable data={vehicles} columns={columns} />}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Vehicle' : 'New Vehicle'}</h2>
              <button className="icon-btn" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">License Plate</label>
                <input className="form-input" value={form.license_plate} onChange={e => setForm({ ...form, license_plate: e.target.value })} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group">
                  <label className="form-label required">Type</label>
                  <select className="form-select" value={form.type} onChange={e => setForm({ ...form, type: e.target.value as typeof form.type })}>
                    {VEHICLE_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">Year</label>
                  <input type="number" min="2000" max="2030" className="form-input" value={form.year} onChange={e => setForm({ ...form, year: Number(e.target.value) })} />
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group">
                  <label className="form-label required">Make</label>
                  <input className="form-input" value={form.make} onChange={e => setForm({ ...form, make: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Model</label>
                  <input className="form-input" value={form.model} onChange={e => setForm({ ...form, model: e.target.value })} />
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group">
                  <label className="form-label">Color</label>
                  <input className="form-input" value={form.color || ''} onChange={e => setForm({ ...form, color: e.target.value || undefined })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Capacity</label>
                  <input type="number" min="1" max="20" className="form-input" value={form.capacity || 4} onChange={e => setForm({ ...form, capacity: Number(e.target.value) })} />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}