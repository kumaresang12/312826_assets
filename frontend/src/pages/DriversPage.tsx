import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { list_drivers, create_driver, update_driver, delete_driver, list_vehicles } from '../api-client';
import type { DriverResponse, DriverCreate, DriverUpdate, DriverListParams, VehicleResponse } from '../types';
import { DRIVER_STATUS_OPTIONS } from '../types';
export default function DriversPage() {
  const [drivers, setDrivers] = useState<DriverResponse[]>([]);
  const [vehicles, setVehicles] = useState<VehicleResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<DriverListParams>({});
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<DriverResponse | null>(null);
  const [form, setForm] = useState<DriverCreate>({ name: '', email: '', phone: '', license_number: '' });
  const [submitting, setSubmitting] = useState(false);
  const loadData = async (p: DriverListParams = {}) => {
    setLoading(true);
    try {
      const [dRes, vRes] = await Promise.all([list_drivers(p), list_vehicles()]);
      setDrivers(dRes.items);
      setVehicles(vRes.items);
      setError(null);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(null), 3000); };
  const openCreate = () => { setEditItem(null); setForm({ name: '', email: '', phone: '', license_number: '' }); setShowModal(true); };
  const openEdit = (d: DriverResponse) => { setEditItem(d); setForm({ name: d.name, email: d.email, phone: d.phone, license_number: d.license_number, vehicle_id: d.vehicle_id || undefined }); setShowModal(true); };
  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      if (editItem) {
        const upd: DriverUpdate = { ...form };
        await update_driver(editItem.id, upd);
        showToast('Driver updated');
      } else {
        await create_driver(form);
        showToast('Driver created');
      }
      setShowModal(false);
      loadData(filters);
    } catch (e) { showToast((e as Error).message); }
    finally { setSubmitting(false); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this driver?')) return;
    try { await delete_driver(id); showToast('Driver deleted'); loadData(filters); }
    catch (e) { showToast((e as Error).message); }
  };
  const handleStatusChange = async (d: DriverResponse, newStatus: string) => {
    try {
      await update_driver(d.id, { status: newStatus as DriverResponse['status'] });
      showToast('Status updated');
      loadData(filters);
    } catch (e) { showToast((e as Error).message); }
  };
  const columns: Column<DriverResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'phone', header: 'Phone' },
    { key: 'status', header: 'Status', render: (v, row) => (
      <select className="filter-select" value={String(v)} onChange={e => handleStatusChange(row, e.target.value)} onClick={e => e.stopPropagation()} style={{ minWidth: '100px' }}>
        {DRIVER_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
      </select>
    )},
    { key: 'rating', header: 'Rating', render: v => <span className="stars">{'★'.repeat(Math.round(Number(v)))}{'☆'.repeat(5 - Math.round(Number(v)))}</span> },
    { key: 'total_trips', header: 'Trips' },
    { key: 'vehicle_license_plate', header: 'Vehicle', render: v => v || '-' },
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
        <h1 className="page-title">Drivers</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Driver</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value || undefined })}>
            <option value="">All</option>
            {DRIVER_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Min Rating</label>
          <input type="number" min="0" max="5" step="0.5" className="filter-input" value={filters.min_rating || ''} onChange={e => setFilters({ ...filters, min_rating: e.target.value ? Number(e.target.value) : undefined })} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input type="text" className="filter-input" placeholder="Name or email" value={filters.search || ''} onChange={e => setFilters({ ...filters, search: e.target.value || undefined })} />
        </div>
      </div>
      {loading && <div className="loading">Loading...</div>}
      {error && <div className="empty-state"><div className="empty-state-title">Error: {error}</div></div>}
      {!loading && !error && drivers.length === 0 && <div className="empty-state"><div className="empty-state-title">No drivers found</div><button className="btn btn-primary" onClick={openCreate}>Add your first driver</button></div>}
      {!loading && !error && drivers.length > 0 && <DataTable data={drivers} columns={columns} />}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Driver' : 'New Driver'}</h2>
              <button className="icon-btn" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Email</label>
                <input type="email" className="form-input" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Phone</label>
                <input className="form-input" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">License Number</label>
                <input className="form-input" value={form.license_number} onChange={e => setForm({ ...form, license_number: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Vehicle</label>
                <select className="form-select" value={form.vehicle_id || ''} onChange={e => setForm({ ...form, vehicle_id: e.target.value || undefined })}>
                  <option value="">None</option>
                  {vehicles.map(v => <option key={v.id} value={v.id}>{v.license_plate} ({v.make} {v.model})</option>)}
                </select>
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