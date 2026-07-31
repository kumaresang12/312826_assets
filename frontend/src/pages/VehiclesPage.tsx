import { useState, useEffect } from 'react';
import { list_vehicles, list_depots, create_vehicle, update_vehicle, delete_vehicle } from '../api-client';
import type { VehicleResponse, VehicleCreate, VehicleUpdate, VehicleListParams, DepotResponse, VehicleStatus } from '../types';
import { VEHICLE_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function VehiclesPage() {
  const [vehicles, setVehicles] = useState<VehicleResponse[]>([]);
  const [depots, setDepots] = useState<DepotResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<VehicleListParams>({ page: 1, page_size: 20 });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState<VehicleResponse | null>(null);
  const [form, setForm] = useState<VehicleCreate>({ name: '', license_plate: '', capacity_weight: 0, capacity_volume: 0, depot_id: '', status: 'available' });
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [statusDropdown, setStatusDropdown] = useState<string | null>(null);
  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [vehicleData, depotData] = await Promise.all([list_vehicles(filters), list_depots({ page_size: 100 })]);
      setVehicles(vehicleData.items);
      setTotal(vehicleData.total);
      setTotalPages(vehicleData.total_pages);
      setDepots(depotData.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const openCreateModal = () => {
    setEditingVehicle(null);
    setForm({ name: '', license_plate: '', capacity_weight: 0, capacity_volume: 0, depot_id: depots[0]?.id || '', status: 'available' });
    setModalOpen(true);
  };
  const openEditModal = (v: VehicleResponse) => {
    setEditingVehicle(v);
    setForm({ name: v.name, license_plate: v.license_plate, capacity_weight: v.capacity_weight, capacity_volume: v.capacity_volume, depot_id: v.depot_id, status: v.status });
    setModalOpen(true);
  };
  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      if (editingVehicle) {
        const updated = await update_vehicle(editingVehicle.id, form as VehicleUpdate);
        setVehicles(prev => prev.map(v => v.id === updated.id ? updated : v));
        setToast('Vehicle updated');
      } else {
        await create_vehicle(form);
        setToast('Vehicle created');
        loadData();
      }
      setModalOpen(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this vehicle?')) return;
    try {
      await delete_vehicle(id);
      setVehicles(prev => prev.filter(v => v.id !== id));
      setToast('Vehicle deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleStatusChange = async (v: VehicleResponse, newStatus: VehicleStatus) => {
    try {
      const updated = await update_vehicle(v.id, { status: newStatus });
      setVehicles(prev => prev.map(item => item.id === updated.id ? updated : item));
      setStatusDropdown(null);
      setToast('Status updated');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const getStatusPill = (status: VehicleStatus) => {
    const cls = status === 'available' ? 'pill-green' : status === 'in_transit' ? 'pill-yellow' : status === 'maintenance' ? 'pill-orange' : 'pill-red';
    return <span className={`pill ${cls}`}>{status}</span>;
  };
  const columns: Column<VehicleResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'license_plate', header: 'License Plate' },
    { key: 'capacity_weight', header: 'Weight (kg)', render: v => `${v} kg` },
    { key: 'capacity_volume', header: 'Volume (m³)', render: v => `${v} m³` },
    { key: 'depot_name', header: 'Depot' },
    { key: 'status', header: 'Status', render: (_, row) => (
      <div className="inline-status">
        <span style={{ cursor: 'pointer' }} onClick={() => setStatusDropdown(statusDropdown === row.id ? null : row.id)}>{getStatusPill(row.status)}</span>
        {statusDropdown === row.id && (
          <div className="status-dropdown">
            {VEHICLE_STATUS_OPTIONS.map(s => (
              <div key={s} className="status-option" onClick={() => handleStatusChange(row, s)}>{s}</div>
            ))}
          </div>
        )}
      </div>
    )},
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell">
        <button className="icon-btn" onClick={() => openEditModal(row)} title="Edit">✏️</button>
        <button className="icon-btn danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Vehicles</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Add Vehicle</button>
      </div>
      <div className="card">
        <div className="filters-bar">
          <input className="filter-input" placeholder="Search..." value={filters.search || ''} onChange={e => setFilters({ ...filters, search: e.target.value, page: 1 })} />
          <select className="filter-select" value={filters.depot_id || ''} onChange={e => setFilters({ ...filters, depot_id: e.target.value || undefined, page: 1 })}>
            <option value="">All Depots</option>
            {depots.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
          <select className="filter-select" value={filters.status || ''} onChange={e => setFilters({ ...filters, status: (e.target.value || undefined) as VehicleStatus | undefined, page: 1 })}>
            <option value="">All Statuses</option>
            {VEHICLE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        {loading ? <div className="loading-page"><div className="loading-spinner"></div></div> : error ? <p style={{ color: 'var(--danger)' }}>{error}</p> : (
          <>
            <DataTable data={vehicles} columns={columns} keyField="id" />
            <div className="pagination">
              <span className="pagination-info">Showing {vehicles.length} of {total}</span>
              <div className="pagination-btns">
                <button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Previous</button>
                <button className="btn btn-secondary btn-sm" disabled={filters.page === totalPages} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingVehicle ? 'Edit Vehicle' : 'Add Vehicle'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">License Plate</label>
                <input className="form-input" value={form.license_plate} onChange={e => setForm({ ...form, license_plate: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Capacity Weight (kg)</label>
                  <input className="form-input" type="number" step="0.01" value={form.capacity_weight} onChange={e => setForm({ ...form, capacity_weight: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Capacity Volume (m³)</label>
                  <input className="form-input" type="number" step="0.01" value={form.capacity_volume} onChange={e => setForm({ ...form, capacity_volume: Number(e.target.value) })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label required">Depot</label>
                <select className="form-select" value={form.depot_id} onChange={e => setForm({ ...form, depot_id: e.target.value })}>
                  <option value="">Select depot</option>
                  {depots.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={form.status || 'available'} onChange={e => setForm({ ...form, status: e.target.value as VehicleStatus })}>
                  {VEHICLE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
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