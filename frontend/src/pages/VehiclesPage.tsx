import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { list_vehicles, create_vehicle, update_vehicle, delete_vehicle } from '../api-client';
import type { Vehicle, VehicleCreate, VehicleUpdate, VehicleListParams } from '../types';
import { VEHICLE_TYPE_OPTIONS, VEHICLE_STATUS_OPTIONS } from '../types';

const statusColors: Record<string, string> = { available: 'pill-green', assigned: 'pill-blue', in_transit: 'pill-yellow', maintenance: 'pill-orange', out_of_service: 'pill-red' };

export default function VehiclesPage() {
  const [items, setItems] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<VehicleListParams>({ page: 1, page_size: 20 });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<Vehicle | null>(null);
  const [form, setForm] = useState<VehicleCreate>({ registration_number: '', type: 'van', capacity_weight_kg: 0, capacity_volume_m3: 0 });
  const [toast, setToast] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadData = async (params: VehicleListParams) => {
    setLoading(true);
    try {
      const res = await list_vehicles(params);
      setItems(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };

  useEffect(() => { loadData(filters); }, [filters]);

  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => { setFilters(f => ({ ...f, search: value || undefined, page: 1 })); }, 300);
    setDebounce(t);
  };

  const handleCreate = async () => {
    setSubmitting(true);
    try {
      await create_vehicle(form);
      setShowModal(false);
      setForm({ registration_number: '', type: 'van', capacity_weight_kg: 0, capacity_volume_m3: 0 });
      loadData(filters);
      setToast('Vehicle created successfully');
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };

  const handleUpdate = async () => {
    if (!editItem) return;
    setSubmitting(true);
    try {
      const data: VehicleUpdate = { ...form };
      await update_vehicle(editItem.id, data);
      setShowModal(false);
      setEditItem(null);
      loadData(filters);
      setToast('Vehicle updated successfully');
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };

  const handleDelete = async (item: Vehicle) => {
    if (!window.confirm(`Delete vehicle "${item.registration_number}"?`)) return;
    try {
      await delete_vehicle(item.id);
      loadData(filters);
      setToast('Vehicle deleted');
    } catch (e) { setToast((e as Error).message); }
  };

  const openCreate = () => {
    setEditItem(null);
    setForm({ registration_number: '', type: 'van', capacity_weight_kg: 0, capacity_volume_m3: 0 });
    setShowModal(true);
  };

  const openEdit = (item: Vehicle) => {
    setEditItem(item);
    setForm({ registration_number: item.registration_number, type: item.type, capacity_weight_kg: item.capacity_weight_kg, capacity_volume_m3: item.capacity_volume_m3, make: item.make, model: item.model, year: item.year, next_maintenance_date: item.next_maintenance_date, notes: item.notes, status: item.status } as any);
    setShowModal(true);
  };

  const columns: Column<Vehicle>[] = [
    { key: 'registration_number', header: 'Registration' },
    { key: 'type', header: 'Type' },
    { key: 'capacity_weight_kg', header: 'Weight (kg)' },
    { key: 'capacity_volume_m3', header: 'Volume (m³)' },
    { key: 'status', header: 'Status', render: v => <span className={`pill ${statusColors[v as string]}`}>{(v as string).replace('_', ' ')}</span> },
    { key: 'next_maintenance_date', header: 'Next Maintenance', render: v => v || '-' }
  ];

  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Vehicles</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Vehicle</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input type="text" className="filter-input" placeholder="Search registration..." onChange={e => handleSearch(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Type</label>
          <select className="filter-select" value={filters.type || ''} onChange={e => setFilters(f => ({ ...f, type: e.target.value as any || undefined, page: 1 }))}>
            <option value="">All</option>
            {VEHICLE_TYPE_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as any || undefined, page: 1 }))}>
            <option value="">All</option>
            {VEHICLE_STATUS_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : error ? <div className="empty-state"><p>Error: {error}</p></div> : (
          <>
            <DataTable data={items} columns={columns} keyField="id" onEdit={openEdit} onDelete={handleDelete} />
            <div className="pagination">
              <span className="pagination-info">Showing {items.length} of {total}</span>
              <div className="pagination-buttons">
                <button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Previous</button>
                <button className="btn btn-secondary btn-sm" disabled={filters.page === totalPages} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editItem ? 'Edit Vehicle' : 'Add Vehicle'}</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label form-required">Registration Number</label>
                <input className="form-input" value={form.registration_number} onChange={e => setForm(f => ({ ...f, registration_number: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label form-required">Type</label>
                <select className="form-select" value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value as any }))}>
                  {VEHICLE_TYPE_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label form-required">Capacity Weight (kg)</label>
                <input type="number" className="form-input" value={form.capacity_weight_kg} onChange={e => setForm(f => ({ ...f, capacity_weight_kg: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label className="form-label form-required">Capacity Volume (m³)</label>
                <input type="number" className="form-input" value={form.capacity_volume_m3} onChange={e => setForm(f => ({ ...f, capacity_volume_m3: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Make</label>
                <input className="form-input" value={form.make || ''} onChange={e => setForm(f => ({ ...f, make: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Model</label>
                <input className="form-input" value={form.model || ''} onChange={e => setForm(f => ({ ...f, model: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Year</label>
                <input type="number" className="form-input" value={form.year || ''} onChange={e => setForm(f => ({ ...f, year: e.target.value ? Number(e.target.value) : null }))} />
              </div>
              {editItem && (
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={(form as any).status || ''} onChange={e => setForm(f => ({ ...f, status: e.target.value as any }))}>
                    {VEHICLE_STATUS_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
                  </select>
                </div>
              )}
              <div className="form-group">
                <label className="form-label">Next Maintenance Date</label>
                <input type="date" className="form-input" value={form.next_maintenance_date || ''} onChange={e => setForm(f => ({ ...f, next_maintenance_date: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm(f => ({ ...f, notes: e.target.value || null }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={editItem ? handleUpdate : handleCreate} disabled={submitting || !form.registration_number}>
                {submitting ? 'Saving...' : editItem ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}