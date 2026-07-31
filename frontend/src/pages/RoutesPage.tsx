import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_routes, list_vehicles, list_depots, list_shipments, create_route, update_route, delete_route, run_optimization, get_optimization_job } from '../api-client';
import type { RouteResponse, RouteCreate, RouteUpdate, RouteListParams, VehicleResponse, DepotResponse, ShipmentResponse, RouteStatus, OptimizationRequest, OptimizationJobResponse } from '../types';
import { ROUTE_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function RoutesPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [routes, setRoutes] = useState<RouteResponse[]>([]);
  const [vehicles, setVehicles] = useState<VehicleResponse[]>([]);
  const [depots, setDepots] = useState<DepotResponse[]>([]);
  const [pendingShipments, setPendingShipments] = useState<ShipmentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const initialStatus = searchParams.get('status') as RouteStatus | null;
  const [filters, setFilters] = useState<RouteListParams>({ page: 1, page_size: 20, status: initialStatus || undefined });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRoute, setEditingRoute] = useState<RouteResponse | null>(null);
  const [form, setForm] = useState<RouteCreate>({ vehicle_id: '', scheduled_date: '', shipment_ids: [] });
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [optimizeModalOpen, setOptimizeModalOpen] = useState(false);
  const [optimizeForm, setOptimizeForm] = useState<OptimizationRequest>({ depot_id: '', scheduled_date: '' });
  const [optimizing, setOptimizing] = useState(false);
  const [optimizationJob, setOptimizationJob] = useState<OptimizationJobResponse | null>(null);
  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [routeData, vehicleData, depotData, shipmentData] = await Promise.all([
        list_routes(filters),
        list_vehicles({ page_size: 100, status: 'available' }),
        list_depots({ page_size: 100 }),
        list_shipments({ page_size: 100, status: 'pending' })
      ]);
      setRoutes(routeData.items);
      setTotal(routeData.total);
      setTotalPages(routeData.total_pages);
      setVehicles(vehicleData.items);
      setDepots(depotData.items);
      setPendingShipments(shipmentData.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const openCreateModal = () => {
    setEditingRoute(null);
    setForm({ vehicle_id: vehicles[0]?.id || '', scheduled_date: new Date().toISOString().split('T')[0], shipment_ids: [] });
    setModalOpen(true);
  };
  const openEditModal = (r: RouteResponse) => {
    setEditingRoute(r);
    setForm({ vehicle_id: r.vehicle_id, scheduled_date: r.scheduled_date, shipment_ids: r.waypoints.filter(w => w.shipment_id).map(w => w.shipment_id) });
    setModalOpen(true);
  };
  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      if (editingRoute) {
        const updated = await update_route(editingRoute.id, form as RouteUpdate);
        setRoutes(prev => prev.map(r => r.id === updated.id ? updated : r));
        setToast('Route updated');
      } else {
        await create_route(form);
        setToast('Route created');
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
    if (!window.confirm('Delete this route?')) return;
    try {
      await delete_route(id);
      setRoutes(prev => prev.filter(r => r.id !== id));
      setToast('Route deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openOptimizeModal = () => {
    setOptimizeForm({ depot_id: depots[0]?.id || '', scheduled_date: new Date().toISOString().split('T')[0] });
    setOptimizationJob(null);
    setOptimizeModalOpen(true);
  };
  const handleRunOptimization = async () => {
    setOptimizing(true);
    try {
      const job = await run_optimization(optimizeForm);
      setOptimizationJob(job);
      pollJob(job.id);
    } catch (e) {
      setToast((e as Error).message);
      setOptimizing(false);
    }
  };
  const pollJob = async (jobId: string) => {
    const poll = async () => {
      try {
        const job = await get_optimization_job(jobId);
        setOptimizationJob(job);
        if (job.status === 'pending' || job.status === 'running') {
          setTimeout(poll, 2000);
        } else {
          setOptimizing(false);
          if (job.status === 'completed') {
            setToast('Optimization completed!');
            loadData();
          } else if (job.status === 'failed') {
            setToast(job.error_message || 'Optimization failed');
          }
        }
      } catch (e) {
        setOptimizing(false);
        setToast((e as Error).message);
      }
    };
    poll();
  };
  const getStatusPill = (status: RouteStatus) => {
    const cls = status === 'draft' ? 'pill-gray' : status === 'optimized' ? 'pill-purple' : status === 'approved' ? 'pill-blue' : status === 'in_progress' ? 'pill-yellow' : 'pill-green';
    return <span className={`pill ${cls}`}>{status}</span>;
  };
  const columns: Column<RouteResponse>[] = [
    { key: 'scheduled_date', header: 'Date' },
    { key: 'vehicle_name', header: 'Vehicle' },
    { key: 'depot_name', header: 'Depot' },
    { key: 'stop_count', header: 'Stops' },
    { key: 'total_distance', header: 'Distance', render: v => v ? `${Number(v).toFixed(1)} km` : '-' },
    { key: 'status', header: 'Status', render: (_, row) => getStatusPill(row.status) },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell">
        <button className="icon-btn" onClick={() => navigate(`/routes/${row.id}`)} title="View">👁️</button>
        <button className="icon-btn" onClick={() => openEditModal(row)} title="Edit">✏️</button>
        <button className="icon-btn danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
      </div>
    )}
  ];
  const toggleShipment = (id: string) => {
    setForm(prev => ({
      ...prev,
      shipment_ids: prev.shipment_ids?.includes(id) ? prev.shipment_ids.filter(s => s !== id) : [...(prev.shipment_ids || []), id]
    }));
  };
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Routes</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-secondary" onClick={openOptimizeModal}>⚡ Run Optimization</button>
          <button className="btn btn-primary" onClick={openCreateModal}>+ Create Route</button>
        </div>
      </div>
      <div className="card">
        <div className="filters-bar">
          <select className="filter-select" value={filters.status || ''} onChange={e => setFilters({ ...filters, status: (e.target.value || undefined) as RouteStatus | undefined, page: 1 })}>
            <option value="">All Statuses</option>
            {ROUTE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          <select className="filter-select" value={filters.vehicle_id || ''} onChange={e => setFilters({ ...filters, vehicle_id: e.target.value || undefined, page: 1 })}>
            <option value="">All Vehicles</option>
            {vehicles.map(v => <option key={v.id} value={v.id}>{v.name}</option>)}
          </select>
          <select className="filter-select" value={filters.depot_id || ''} onChange={e => setFilters({ ...filters, depot_id: e.target.value || undefined, page: 1 })}>
            <option value="">All Depots</option>
            {depots.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
          <input className="filter-input" type="date" value={filters.date_from || ''} onChange={e => setFilters({ ...filters, date_from: e.target.value || undefined, page: 1 })} />
          <input className="filter-input" type="date" value={filters.date_to || ''} onChange={e => setFilters({ ...filters, date_to: e.target.value || undefined, page: 1 })} />
        </div>
        {loading ? <div className="loading-page"><div className="loading-spinner"></div></div> : error ? <p style={{ color: 'var(--danger)' }}>{error}</p> : (
          <>
            <DataTable data={routes} columns={columns} keyField="id" />
            <div className="pagination">
              <span className="pagination-info">Showing {routes.length} of {total}</span>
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
              <h2 className="modal-title">{editingRoute ? 'Edit Route' : 'Create Route'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Vehicle</label>
                <select className="form-select" value={form.vehicle_id} onChange={e => setForm({ ...form, vehicle_id: e.target.value })}>
                  <option value="">Select vehicle</option>
                  {vehicles.map(v => <option key={v.id} value={v.id}>{v.name} ({v.license_plate})</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Scheduled Date</label>
                <input className="form-input" type="date" value={form.scheduled_date} onChange={e => setForm({ ...form, scheduled_date: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Shipments</label>
                <div style={{ maxHeight: '200px', overflowY: 'auto', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '0.5rem' }}>
                  {pendingShipments.length === 0 ? <p style={{ color: 'var(--text-muted)' }}>No pending shipments</p> : pendingShipments.map(s => (
                    <label key={s.id} className="form-checkbox" style={{ marginBottom: '0.5rem' }}>
                      <input type="checkbox" checked={form.shipment_ids?.includes(s.id) || false} onChange={() => toggleShipment(s.id)} />
                      {s.reference} - {s.customer_name}
                    </label>
                  ))}
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {optimizeModalOpen && (
        <div className="modal-overlay" onClick={() => !optimizing && setOptimizeModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Run Optimization</h2>
              {!optimizing && <button className="modal-close" onClick={() => setOptimizeModalOpen(false)}>&times;</button>}
            </div>
            <div className="modal-body">
              {optimizationJob ? (
                <div>
                  <p><strong>Status:</strong> {optimizationJob.status}</p>
                  <p><strong>Shipments:</strong> {optimizationJob.shipments_count}</p>
                  <p><strong>Vehicles:</strong> {optimizationJob.vehicles_count}</p>
                  {optimizationJob.routes_created !== null && <p><strong>Routes Created:</strong> {optimizationJob.routes_created}</p>}
                  {optimizationJob.distance_reduction_percent !== null && <p><strong>Distance Reduction:</strong> {optimizationJob.distance_reduction_percent.toFixed(1)}%</p>}
                  {optimizationJob.error_message && <p style={{ color: 'var(--danger)' }}><strong>Error:</strong> {optimizationJob.error_message}</p>}
                  {optimizing && <div style={{ marginTop: '1rem', textAlign: 'center' }}><div className="loading-spinner"></div><p>Optimizing...</p></div>}
                </div>
              ) : (
                <>
                  <div className="form-group">
                    <label className="form-label required">Depot</label>
                    <select className="form-select" value={optimizeForm.depot_id} onChange={e => setOptimizeForm({ ...optimizeForm, depot_id: e.target.value })}>
                      <option value="">Select depot</option>
                      {depots.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Scheduled Date</label>
                    <input className="form-input" type="date" value={optimizeForm.scheduled_date} onChange={e => setOptimizeForm({ ...optimizeForm, scheduled_date: e.target.value })} />
                  </div>
                </>
              )}
            </div>
            <div className="modal-footer">
              {!optimizationJob && <button className="btn btn-secondary" onClick={() => setOptimizeModalOpen(false)}>Cancel</button>}
              {!optimizationJob && <button className="btn btn-primary" onClick={handleRunOptimization} disabled={optimizing || !optimizeForm.depot_id || !optimizeForm.scheduled_date}>{optimizing ? 'Running...' : 'Run Optimization'}</button>}
              {optimizationJob && !optimizing && <button className="btn btn-primary" onClick={() => setOptimizeModalOpen(false)}>Close</button>}
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}