import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_drivers, create_driver, update_driver, delete_driver, update_driver_status } from '../api-client';
import type { DriverResponse, DriverCreate, DriverUpdate, DriverListParams, DriverStatus } from '../types';
import { DRIVER_STATUS_OPTIONS, ZONE_OPTIONS, VEHICLE_TYPE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function DriversPage() {
  const [searchParams] = useSearchParams();
  const [drivers, setDrivers] = useState<DriverResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<DriverListParams>({ status: searchParams.get('status') as DriverStatus | undefined });
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<DriverResponse | null>(null);
  const [form, setForm] = useState<DriverCreate>({ name: '', phone: '', zone: 'nyc_midtown' });
  const [submitting, setSubmitting] = useState(false);
  const loadData = async (params: DriverListParams) => {
    setLoading(true);
    try {
      const res = await list_drivers(params);
      setDrivers(res.items);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const openCreate = () => {
    setEditItem(null);
    setForm({ name: '', phone: '', zone: 'nyc_midtown', vehicle_type: 'bicycle' });
    setModalOpen(true);
  };
  const openEdit = (d: DriverResponse) => {
    setEditItem(d);
    setForm({ name: d.name, phone: d.phone, email: d.email, zone: d.zone, vehicle_type: d.vehicle_type });
    setModalOpen(true);
  };
  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      if (editItem) {
        const updated = await update_driver(editItem.id, form as DriverUpdate);
        setDrivers(prev => prev.map(d => d.id === updated.id ? updated : d));
        setToast('Driver updated');
      } else {
        const created = await create_driver(form);
        setDrivers(prev => [...prev, created]);
        setToast('Driver created');
      }
      setModalOpen(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this driver?')) return;
    try {
      await delete_driver(id);
      setDrivers(prev => prev.filter(d => d.id !== id));
      setToast('Driver deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleStatusChange = async (d: DriverResponse, status: DriverStatus) => {
    try {
      const updated = await update_driver_status(d.id, status);
      setDrivers(prev => prev.map(x => x.id === updated.id ? updated : x));
      setToast('Status updated');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const clearFilters = () => setFilters({});
  const statusPillClass = (s: DriverStatus) => {
    const map: Record<DriverStatus, string> = { available: 'pill-green', on_delivery: 'pill-blue', offline: 'pill-gray' };
    return map[s];
  };
  const columns: Column<DriverResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'phone', header: 'Phone' },
    { key: 'zone', header: 'Zone', render: v => String(v).replace(/_/g, ' ') },
    { key: 'vehicle_type', header: 'Vehicle', render: v => String(v).charAt(0).toUpperCase() + String(v).slice(1) },
    { key: 'status', header: 'Status', render: (v, row) => (
      <select className="inline-select" value={String(v)} onClick={e => e.stopPropagation()} onChange={e => handleStatusChange(row, e.target.value as DriverStatus)}>
        {DRIVER_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
      </select>
    )},
    { key: 'on_time_rate', header: 'On-Time %', render: v => `${Number(v).toFixed(1)}%` },
    { key: 'deliveries_today', header: 'Today' }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Drivers</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Driver</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input className="filter-input" placeholder="Name or phone..." value={filters.search || ''} onChange={e => setFilters(f => ({ ...f, search: e.target.value }))} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as DriverStatus || undefined }))}>
            <option value="">All</option>
            {DRIVER_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Zone</label>
          <select className="filter-select" value={filters.zone || ''} onChange={e => setFilters(f => ({ ...f, zone: e.target.value as typeof filters.zone || undefined }))}>
            <option value="">All</option>
            {ZONE_OPTIONS.map(z => <option key={z} value={z}>{z.replace(/_/g, ' ')}</option>)}
          </select>
        </div>
        <button className="btn btn-secondary btn-sm" onClick={clearFilters}>Clear</button>
      </div>
      {loading ? <div className="loading">Loading...</div> : (
        <DataTable<DriverResponse>
          data={drivers}
          columns={columns}
          actions={d => (
            <div className="actions">
              <button className="icon-btn" onClick={() => openEdit(d)}>✏️</button>
              <button className="icon-btn" onClick={() => handleDelete(d.id)}>🗑️</button>
            </div>
          )}
        />
      )}
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">{editItem ? 'Edit Driver' : 'Add Driver'}</h2><button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Name</label><input className="form-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label required">Phone</label><input className="form-input" value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Email</label><input type="email" className="form-input" value={form.email || ''} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label required">Zone</label><select className="form-select" value={form.zone} onChange={e => setForm(f => ({ ...f, zone: e.target.value as typeof form.zone }))}>{ZONE_OPTIONS.map(z => <option key={z} value={z}>{z.replace(/_/g, ' ')}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Vehicle Type</label><select className="form-select" value={form.vehicle_type || 'bicycle'} onChange={e => setForm(f => ({ ...f, vehicle_type: e.target.value as typeof form.vehicle_type }))}>{VEHICLE_TYPE_OPTIONS.map(v => <option key={v} value={v}>{v.charAt(0).toUpperCase() + v.slice(1)}</option>)}</select></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button><button className="btn btn-primary" onClick={handleSubmit} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}