import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { list_route_instances, create_route_instance, update_route_instance, delete_route_instance, assign_vehicle_to_route, assign_driver_to_route, dispatch_route_instance, list_route_templates, list_vehicles, list_drivers } from '../api-client';
import type { RouteInstance, RouteInstanceCreate, RouteInstanceUpdate, RouteInstanceListParams, RouteTemplate, Vehicle, Driver } from '../types';
import { ROUTE_INSTANCE_STATUS_OPTIONS } from '../types';

const statusColors: Record<string, string> = { draft: 'pill-gray', assigned: 'pill-blue', dispatched: 'pill-purple', in_progress: 'pill-yellow', completed: 'pill-green', cancelled: 'pill-red' };

export default function RouteInstancesPage() {
  const [items, setItems] = useState<RouteInstance[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<RouteInstanceListParams>({ page: 1, page_size: 20 });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [showModal, setShowModal] = useState(false);
  const [showVehicleModal, setShowVehicleModal] = useState(false);
  const [showDriverModal, setShowDriverModal] = useState(false);
  const [showDispatchModal, setShowDispatchModal] = useState(false);
  const [editItem, setEditItem] = useState<RouteInstance | null>(null);
  const [selectedRoute, setSelectedRoute] = useState<RouteInstance | null>(null);
  const [form, setForm] = useState<RouteInstanceCreate>({ template_id: '', execution_date: '', start_time: '08:00' });
  const [templates, setTemplates] = useState<RouteTemplate[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [selectedVehicle, setSelectedVehicle] = useState('');
  const [selectedDriver, setSelectedDriver] = useState('');
  const [dispatchNotes, setDispatchNotes] = useState('');
  const [toast, setToast] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadData = async (params: RouteInstanceListParams) => {
    setLoading(true);
    try {
      const res = await list_route_instances(params);
      setItems(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };

  const loadTemplates = async () => {
    try {
      const res = await list_route_templates({ page_size: 100, is_active: true });
      setTemplates(res.items);
    } catch (e) { console.error(e); }
  };

  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { loadTemplates(); }, []);

  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => { setFilters(f => ({ ...f, search: value || undefined, page: 1 })); }, 300);
    setDebounce(t);
  };

  const handleCreate = async () => {
    setSubmitting(true);
    try {
      await create_route_instance(form);
      setShowModal(false);
      setForm({ template_id: '', execution_date: '', start_time: '08:00' });
      loadData(filters);
      setToast('Route created successfully');
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };

  const handleUpdate = async () => {
    if (!editItem) return;
    setSubmitting(true);
    try {
      const data: RouteInstanceUpdate = { execution_date: form.execution_date, start_time: form.start_time, estimated_duration_minutes: form.estimated_duration_minutes, notes: form.notes };
      await update_route_instance(editItem.id, data);
      setShowModal(false);
      setEditItem(null);
      loadData(filters);
      setToast('Route updated successfully');
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };

  const handleDelete = async (item: RouteInstance) => {
    if (!window.confirm(`Delete route "${item.route_number}"?`)) return;
    try {
      await delete_route_instance(item.id);
      loadData(filters);
      setToast('Route deleted');
    } catch (e) { setToast((e as Error).message); }
  };

  const openCreate = () => {
    setEditItem(null);
    setForm({ template_id: '', execution_date: '', start_time: '08:00' });
    setShowModal(true);
  };

  const openEdit = (item: RouteInstance) => {
    setEditItem(item);
    setForm({ template_id: item.template_id, execution_date: item.execution_date, start_time: item.start_time, estimated_duration_minutes: item.estimated_duration_minutes, notes: item.notes });
    setShowModal(true);
  };

  const openAssignVehicle = async (item: RouteInstance) => {
    setSelectedRoute(item);
    setSelectedVehicle('');
    try {
      const res = await list_vehicles({ status: 'available', available_date: item.execution_date, page_size: 100 });
      setVehicles(res.items);
    } catch (e) { setToast((e as Error).message); return; }
    setShowVehicleModal(true);
  };

  const openAssignDriver = async (item: RouteInstance) => {
    setSelectedRoute(item);
    setSelectedDriver('');
    try {
      const res = await list_drivers({ status: 'available', available_date: item.execution_date, page_size: 100 });
      setDrivers(res.items);
    } catch (e) { setToast((e as Error).message); return; }
    setShowDriverModal(true);
  };

  const openDispatch = (item: RouteInstance) => {
    setSelectedRoute(item);
    setDispatchNotes('');
    setShowDispatchModal(true);
  };

  const handleAssignVehicle = async () => {
    if (!selectedRoute || !selectedVehicle) return;
    setSubmitting(true);
    try {
      await assign_vehicle_to_route(selectedRoute.id, { vehicle_id: selectedVehicle });
      setShowVehicleModal(false);
      loadData(filters);
      setToast('Vehicle assigned');
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };

  const handleAssignDriver = async () => {
    if (!selectedRoute || !selectedDriver) return;
    setSubmitting(true);
    try {
      await assign_driver_to_route(selectedRoute.id, { driver_id: selectedDriver });
      setShowDriverModal(false);
      loadData(filters);
      setToast('Driver assigned');
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };

  const handleDispatch = async () => {
    if (!selectedRoute) return;
    setSubmitting(true);
    try {
      await dispatch_route_instance(selectedRoute.id, { dispatch_notes: dispatchNotes || undefined });
      setShowDispatchModal(false);
      loadData(filters);
      setToast('Route dispatched');
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };

  const columns: Column<RouteInstance>[] = [
    { key: 'route_number', header: 'Route #' },
    { key: 'template_name', header: 'Template' },
    { key: 'execution_date', header: 'Date' },
    { key: 'start_time', header: 'Time' },
    { key: 'status', header: 'Status', render: v => <span className={`pill ${statusColors[v as string]}`}>{(v as string).replace('_', ' ')}</span> },
    { key: 'vehicle', header: 'Vehicle', render: (_, row) => row.vehicle?.registration_number || '-' },
    { key: 'driver', header: 'Driver', render: (_, row) => row.driver?.full_name || '-' },
    { key: 'stop_count', header: 'Stops' }
  ];

  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Routes</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Create Route</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input type="text" className="filter-input" placeholder="Search route #..." onChange={e => handleSearch(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as any || undefined, page: 1 }))}>
            <option value="">All</option>
            {ROUTE_INSTANCE_STATUS_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Date From</label>
          <input type="date" className="filter-input" value={filters.execution_date_from || ''} onChange={e => setFilters(f => ({ ...f, execution_date_from: e.target.value || undefined, page: 1 }))} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Date To</label>
          <input type="date" className="filter-input" value={filters.execution_date_to || ''} onChange={e => setFilters(f => ({ ...f, execution_date_to: e.target.value || undefined, page: 1 }))} />
        </div>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : error ? <div className="empty-state"><p>Error: {error}</p></div> : (
          <>
            <DataTable data={items} columns={columns} keyField="id" onEdit={openEdit} onDelete={handleDelete}
              renderActions={row => (
                <>
                  {!row.vehicle_id && (row.status === 'draft' || row.status === 'assigned') && (
                    <button className="btn btn-secondary btn-sm" onClick={() => openAssignVehicle(row)}>Assign Vehicle</button>
                  )}
                  {!row.driver_id && (row.status === 'draft' || row.status === 'assigned') && (
                    <button className="btn btn-secondary btn-sm" onClick={() => openAssignDriver(row)}>Assign Driver</button>
                  )}
                  {row.status === 'assigned' && row.vehicle_id && row.driver_id && (
                    <button className="btn btn-primary btn-sm" onClick={() => openDispatch(row)}>Dispatch</button>
                  )}
                </>
              )}
            />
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
              <h3 className="modal-title">{editItem ? 'Edit Route' : 'Create Route'}</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="modal-body">
              {!editItem && (
                <div className="form-group">
                  <label className="form-label form-required">Template</label>
                  <select className="form-select" value={form.template_id} onChange={e => setForm(f => ({ ...f, template_id: e.target.value }))}>
                    <option value="">Select template...</option>
                    {templates.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                  </select>
                </div>
              )}
              <div className="form-group">
                <label className="form-label form-required">Execution Date</label>
                <input type="date" className="form-input" value={form.execution_date} onChange={e => setForm(f => ({ ...f, execution_date: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label form-required">Start Time</label>
                <input type="time" className="form-input" value={form.start_time} onChange={e => setForm(f => ({ ...f, start_time: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Duration Override (minutes)</label>
                <input type="number" className="form-input" value={form.estimated_duration_minutes || ''} onChange={e => setForm(f => ({ ...f, estimated_duration_minutes: e.target.value ? Number(e.target.value) : null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm(f => ({ ...f, notes: e.target.value || null }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={editItem ? handleUpdate : handleCreate} disabled={submitting || (!editItem && !form.template_id) || !form.execution_date || !form.start_time}>
                {submitting ? 'Saving...' : editItem ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {showVehicleModal && (
        <div className="modal-overlay" onClick={() => setShowVehicleModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Assign Vehicle</h3>
              <button className="modal-close" onClick={() => setShowVehicleModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label form-required">Vehicle</label>
                <select className="form-select" value={selectedVehicle} onChange={e => setSelectedVehicle(e.target.value)}>
                  <option value="">Select vehicle...</option>
                  {vehicles.map(v => <option key={v.id} value={v.id}>{v.registration_number} ({v.type})</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowVehicleModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleAssignVehicle} disabled={submitting || !selectedVehicle}>
                {submitting ? 'Assigning...' : 'Assign'}
              </button>
            </div>
          </div>
        </div>
      )}
      {showDriverModal && (
        <div className="modal-overlay" onClick={() => setShowDriverModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Assign Driver</h3>
              <button className="modal-close" onClick={() => setShowDriverModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label form-required">Driver</label>
                <select className="form-select" value={selectedDriver} onChange={e => setSelectedDriver(e.target.value)}>
                  <option value="">Select driver...</option>
                  {drivers.map(d => <option key={d.id} value={d.id}>{d.full_name} ({d.license_class})</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowDriverModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleAssignDriver} disabled={submitting || !selectedDriver}>
                {submitting ? 'Assigning...' : 'Assign'}
              </button>
            </div>
          </div>
        </div>
      )}
      {showDispatchModal && (
        <div className="modal-overlay" onClick={() => setShowDispatchModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Dispatch Route</h3>
              <button className="modal-close" onClick={() => setShowDispatchModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <p style={{ marginBottom: '1rem' }}>Confirm dispatch of route <strong>{selectedRoute?.route_number}</strong>?</p>
              <div className="form-group">
                <label className="form-label">Dispatch Notes</label>
                <textarea className="form-textarea" value={dispatchNotes} onChange={e => setDispatchNotes(e.target.value)} placeholder="Optional notes..." />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowDispatchModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleDispatch} disabled={submitting}>
                {submitting ? 'Dispatching...' : 'Dispatch'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}