import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { RouteResponse, CreateRouteRequest, UpdateRouteRequest, RouteListParams, ROUTE_STATUS_OPTIONS } from '../types';
import { get_routes, create_route, update_route, delete_route, optimize_route, dispatch_route, get_fleet } from '../api-client';

export default function RoutesPage() {
  const [routes, setRoutes] = useState<RouteResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingRoute, setEditingRoute] = useState<RouteResponse | null>(null);
  const [form, setForm] = useState<CreateRouteRequest>({ planned_date: '', order_ids: [] });
  const [editForm, setEditForm] = useState<UpdateRouteRequest>({});
  const [filters, setFilters] = useState<RouteListParams>({});
  const [toast, setToast] = useState<string | null>(null);
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [drivers, setDrivers] = useState<any[]>([]);
  const [optimizing, setOptimizing] = useState<string | null>(null);
  const [dispatching, setDispatching] = useState<string | null>(null);

  useEffect(() => {
    loadRoutes();
    loadFleetData();
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadRoutes = async () => {
    try {
      setLoading(true);
      const response = await get_routes(filters);
      setRoutes(response.items);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadFleetData = async () => {
    try {
      const fleet = await get_fleet();
      setVehicles(fleet.vehicles);
      setDrivers(fleet.drivers);
    } catch (error) {
      console.error('Failed to load fleet data:', error);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const newRoute = await create_route(form);
      setRoutes([newRoute, ...routes]);
      setShowCreateModal(false);
      setForm({ planned_date: '', order_ids: [] });
      setToast('Route created successfully');
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRoute) return;
    try {
      const updatedRoute = await update_route(editingRoute.id, editForm);
      setRoutes(routes.map(r => r.id === updatedRoute.id ? updatedRoute : r));
      setShowEditModal(false);
      setEditingRoute(null);
      setEditForm({});
      setToast('Route updated successfully');
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this route?')) return;
    try {
      await delete_route(id);
      setRoutes(routes.filter(r => r.id !== id));
      setToast('Route deleted successfully');
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const handleOptimize = async (id: string) => {
    try {
      setOptimizing(id);
      const updatedRoute = await optimize_route(id);
      setRoutes(routes.map(r => r.id === updatedRoute.id ? updatedRoute : r));
      setToast('Route optimized successfully');
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setOptimizing(null);
    }
  };

  const handleDispatch = async (id: string) => {
    try {
      setDispatching(id);
      const updatedRoute = await dispatch_route(id);
      setRoutes(routes.map(r => r.id === updatedRoute.id ? updatedRoute : r));
      setToast('Route dispatched successfully');
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setDispatching(null);
    }
  };

  const openEditModal = (route: RouteResponse) => {
    setEditingRoute(route);
    setEditForm({
      planned_date: route.planned_date,
      vehicle_id: route.vehicle_id,
      driver_id: route.driver_id,
      status: route.status as 'DRAFT' | 'CANCELLED',
    });
    setShowEditModal(true);
  };

  const columns: Column<RouteResponse>[] = [
    { key: 'route_number', header: 'Route Number' },
    {
      key: 'status',
      header: 'Status',
      render: (value) => (
        <span className={`status-pill status-${String(value).toLowerCase()}`}>
          {String(value)}
        </span>
      ),
    },
    { key: 'planned_date', header: 'Planned Date' },
    {
      key: 'vehicle_id',
      header: 'Vehicle',
      render: (value) => {
        const vehicle = vehicles.find(v => v.id === value);
        return vehicle ? vehicle.registration : 'Unassigned';
      },
    },
    {
      key: 'driver_id',
      header: 'Driver',
      render: (value) => {
        const driver = drivers.find(d => d.id === value);
        return driver ? driver.name : 'Unassigned';
      },
    },
    { key: 'total_stops', header: 'Stops' },
    { key: 'total_distance_km', header: 'Distance (km)', render: (value) => Number(value).toFixed(1) },
    { key: 'estimated_duration_hours', header: 'Duration (hrs)', render: (value) => Number(value).toFixed(1) },
    {
      key: 'id',
      header: 'Actions',
      render: (_, route) => (
        <div className="action-buttons">
          <button className="btn btn-sm btn-secondary" onClick={() => openEditModal(route)}>
            Edit
          </button>
          {route.status === 'DRAFT' && (
            <button
              className="btn btn-sm btn-primary"
              onClick={() => handleOptimize(route.id)}
              disabled={optimizing === route.id}
            >
              {optimizing === route.id ? 'Optimizing...' : 'Optimize'}
            </button>
          )}
          {route.status === 'OPTIMIZED' && (
            <button
              className="btn btn-sm btn-primary"
              onClick={() => handleDispatch(route.id)}
              disabled={dispatching === route.id}
            >
              {dispatching === route.id ? 'Dispatching...' : 'Dispatch'}
            </button>
          )}
          <button className="btn btn-sm btn-danger" onClick={() => handleDelete(route.id)}>
            Delete
          </button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Routes</h1>
        <p className="page-subtitle">Manage delivery routes and optimization</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Routes</h2>
          <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
            + Create Route
          </button>
        </div>

        <div className="card-content">
          <div className="filters">
            <div className="filter-group">
              <label className="filter-label">Status</label>
              <select
                className="form-select"
                value={filters.status || ''}
                onChange={(e) => setFilters({ ...filters, status: e.target.value || undefined })}
              >
                <option value="">All Statuses</option>
                {ROUTE_STATUS_OPTIONS.map(status => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </select>
            </div>
            <div className="filter-group">
              <label className="filter-label">Driver</label>
              <select
                className="form-select"
                value={filters.driver_id || ''}
                onChange={(e) => setFilters({ ...filters, driver_id: e.target.value || undefined })}
              >
                <option value="">All Drivers</option>
                {drivers.map(driver => (
                  <option key={driver.id} value={driver.id}>{driver.name}</option>
                ))}
              </select>
            </div>
            <div className="filter-group">
              <label className="filter-label">Vehicle</label>
              <select
                className="form-select"
                value={filters.vehicle_id || ''}
                onChange={(e) => setFilters({ ...filters, vehicle_id: e.target.value || undefined })}
              >
                <option value="">All Vehicles</option>
                {vehicles.map(vehicle => (
                  <option key={vehicle.id} value={vehicle.id}>{vehicle.registration}</option>
                ))}
              </select>
            </div>
            <div className="filter-group">
              <label className="filter-label">Date</label>
              <input
                type="date"
                className="form-input"
                value={filters.date || ''}
                onChange={(e) => setFilters({ ...filters, date: e.target.value || undefined })}
              />
            </div>
            <button className="btn btn-secondary" onClick={loadRoutes}>
              Refresh
            </button>
          </div>

          <DataTable<RouteResponse>
            data={routes}
            columns={columns}
            loading={loading}
            emptyMessage="No routes found"
          />
        </div>
      </div>

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Create Route</h3>
              <button className="btn btn-sm btn-secondary" onClick={() => setShowCreateModal(false)}>
                ×
              </button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Planned Date *</label>
                  <input
                    type="date"
                    className="form-input"
                    value={form.planned_date}
                    onChange={(e) => setForm({ ...form, planned_date: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Vehicle</label>
                  <select
                    className="form-select"
                    value={form.vehicle_id || ''}
                    onChange={(e) => setForm({ ...form, vehicle_id: e.target.value || null })}
                  >
                    <option value="">Select Vehicle</option>
                    {vehicles.filter(v => v.status === 'AVAILABLE').map(vehicle => (
                      <option key={vehicle.id} value={vehicle.id}>{vehicle.registration}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Driver</label>
                  <select
                    className="form-select"
                    value={form.driver_id || ''}
                    onChange={(e) => setForm({ ...form, driver_id: e.target.value || null })}
                  >
                    <option value="">Select Driver</option>
                    {drivers.filter(d => d.status === 'AVAILABLE').map(driver => (
                      <option key={driver.id} value={driver.id}>{driver.name}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create Route
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && editingRoute && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Route</h3>
              <button className="btn btn-sm btn-secondary" onClick={() => setShowEditModal(false)}>
                ×
              </button>
            </div>
            <form onSubmit={handleEdit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Planned Date</label>
                  <input
                    type="date"
                    className="form-input"
                    value={editForm.planned_date || ''}
                    onChange={(e) => setEditForm({ ...editForm, planned_date: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Vehicle</label>
                  <select
                    className="form-select"
                    value={editForm.vehicle_id || ''}
                    onChange={(e) => setEditForm({ ...editForm, vehicle_id: e.target.value || null })}
                  >
                    <option value="">Select Vehicle</option>
                    {vehicles.map(vehicle => (
                      <option key={vehicle.id} value={vehicle.id}>{vehicle.registration}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Driver</label>
                  <select
                    className="form-select"
                    value={editForm.driver_id || ''}
                    onChange={(e) => setEditForm({ ...editForm, driver_id: e.target.value || null })}
                  >
                    <option value="">Select Driver</option>
                    {drivers.map(driver => (
                      <option key={driver.id} value={driver.id}>{driver.name}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-select"
                    value={editForm.status || ''}
                    onChange={(e) => setEditForm({ ...editForm, status: e.target.value as 'DRAFT' | 'CANCELLED' })}
                  >
                    <option value="DRAFT">DRAFT</option>
                    <option value="CANCELLED">CANCELLED</option>
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update Route
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">
          {toast}
        </div>
      )}
    </div>
  );
}