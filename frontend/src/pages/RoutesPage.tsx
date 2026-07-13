import { useState, useEffect } from 'react'
import { get_routes, create_route, update_route, delete_route, get_drivers, get_vehicles } from '../api-client'
import type { RouteResponse, RouteRequest, RouteListParams, DriverResponse, VehicleResponse } from '../types'
import { ROUTE_STATUS_OPTIONS } from '../types'
import DataTable, { Column } from '../components/DataTable'

export default function RoutesPage() {
  const [routes, setRoutes] = useState<RouteResponse[]>([])
  const [drivers, setDrivers] = useState<DriverResponse[]>([])
  const [vehicles, setVehicles] = useState<VehicleResponse[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [editingRoute, setEditingRoute] = useState<RouteResponse | null>(null)
  const [filters, setFilters] = useState<RouteListParams>({})
  const [toast, setToast] = useState<string | null>(null)

  const [formData, setFormData] = useState<RouteRequest>({
    route_name: '',
    start_location: '',
    end_location: '',
    driver_id: '',
    vehicle_id: '',
    status: 'planned',
    scheduled_start: undefined,
    estimated_duration_minutes: undefined,
    distance_km: undefined,
    notes: undefined
  })

  const loadRoutes = async (params: RouteListParams = {}) => {
    setLoading(true)
    try {
      const response = await get_routes(params)
      setRoutes(response.items)
      setError(null)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadDriversAndVehicles = async () => {
    try {
      const [driversRes, vehiclesRes] = await Promise.all([
        get_drivers(),
        get_vehicles()
      ])
      setDrivers(driversRes.items)
      setVehicles(vehiclesRes.items)
    } catch (err) {
      setError((err as Error).message)
    }
  }

  useEffect(() => {
    loadRoutes(filters)
  }, [filters])

  useEffect(() => {
    loadDriversAndVehicles()
  }, [])

  const handleFilterChange = (key: keyof RouteListParams, value: string) => {
    setFilters(prev => ({
      ...prev,
      [key]: value === '' ? undefined : value
    }))
  }

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newRoute = await create_route(formData)
      setRoutes(prev => [newRoute, ...prev])
      setShowCreateModal(false)
      setFormData({
        route_name: '',
        start_location: '',
        end_location: '',
        driver_id: '',
        vehicle_id: '',
        status: 'planned',
        scheduled_start: undefined,
        estimated_duration_minutes: undefined,
        distance_km: undefined,
        notes: undefined
      })
      setToast('Route created successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingRoute) return
    try {
      const updatedRoute = await update_route(editingRoute.id, formData)
      setRoutes(prev => prev.map(r => r.id === editingRoute.id ? updatedRoute : r))
      setEditingRoute(null)
      setToast('Route updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this route?')) return
    try {
      await delete_route(id)
      setRoutes(prev => prev.filter(r => r.id !== id))
      setToast('Route deleted successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleEdit = (route: RouteResponse) => {
    setFormData({
      route_name: route.route_name,
      start_location: route.start_location,
      end_location: route.end_location,
      driver_id: route.driver_id,
      vehicle_id: route.vehicle_id,
      status: route.status,
      scheduled_start: route.scheduled_start,
      estimated_duration_minutes: route.estimated_duration_minutes,
      distance_km: route.distance_km,
      notes: route.notes
    })
    setEditingRoute(route)
  }

  const getDriverName = (id: string) => {
    const driver = drivers.find(d => d.id === id)
    return driver ? `${driver.first_name} ${driver.last_name}` : id
  }

  const getVehiclePlate = (id: string) => {
    const vehicle = vehicles.find(v => v.id === id)
    return vehicle ? vehicle.license_plate : id
  }

  const columns: Column<RouteResponse>[] = [
    { key: 'route_name', header: 'Route Name' },
    { 
      key: 'driver_id', 
      header: 'Driver',
      render: (value) => getDriverName(String(value))
    },
    { 
      key: 'vehicle_id', 
      header: 'Vehicle',
      render: (value) => getVehiclePlate(String(value))
    },
    { 
      key: 'status', 
      header: 'Status',
      render: (value) => <span className={`status-pill status-${value}`}>{String(value)}</span>
    },
    { 
      key: 'scheduled_start', 
      header: 'Scheduled Start',
      render: (value) => value ? new Date(String(value)).toLocaleString() : 'N/A'
    },
    { 
      key: 'distance_km', 
      header: 'Distance (km)',
      render: (value) => value ? Number(value).toFixed(1) : 'N/A'
    },
    { 
      key: 'estimated_duration_minutes', 
      header: 'Duration (min)',
      render: (value) => value ? String(value) : 'N/A'
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div style={{ display: 'flex', gap: '8px' }}>
          <button className="btn-icon" onClick={() => handleEdit(row)}>
            ✏️
          </button>
          <button className="btn-icon" onClick={() => handleDelete(row.id)}>
            🗑️
          </button>
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Routes</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          + Add Route
        </button>
      </div>
      
      <div className="page-content">
        <div className="filters">
          <div className="filter-group">
            <label className="filter-label">Status</label>
            <select 
              className="filter-select"
              value={filters.status || ''}
              onChange={(e) => handleFilterChange('status', e.target.value)}
            >
              <option value="">All</option>
              {ROUTE_STATUS_OPTIONS.map(status => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </div>
          
          <div className="filter-group">
            <label className="filter-label">Driver</label>
            <select 
              className="filter-select"
              value={filters.driver_id || ''}
              onChange={(e) => handleFilterChange('driver_id', e.target.value)}
            >
              <option value="">All Drivers</option>
              {drivers.map(driver => (
                <option key={driver.id} value={driver.id}>
                  {driver.first_name} {driver.last_name}
                </option>
              ))}
            </select>
          </div>
          
          <div className="filter-group">
            <label className="filter-label">Vehicle</label>
            <select 
              className="filter-select"
              value={filters.vehicle_id || ''}
              onChange={(e) => handleFilterChange('vehicle_id', e.target.value)}
            >
              <option value="">All Vehicles</option>
              {vehicles.map(vehicle => (
                <option key={vehicle.id} value={vehicle.id}>
                  {vehicle.license_plate}
                </option>
              ))}
            </select>
          </div>
          
          <button className="btn btn-secondary" onClick={() => loadRoutes(filters)}>
            🔄 Refresh
          </button>
        </div>

        {loading && <div className="loading-spinner"></div>}
        {error && <div className="toast error">{error}</div>}
        
        <DataTable data={routes} columns={columns} />
      </div>

      {(showCreateModal || editingRoute) && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">
                {editingRoute ? 'Edit Route' : 'Create Route'}
              </h2>
              <button 
                className="modal-close"
                onClick={() => {
                  setShowCreateModal(false)
                  setEditingRoute(null)
                }}
              >
                ×
              </button>
            </div>
            
            <form onSubmit={editingRoute ? handleEditSubmit : handleCreateSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Route Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.route_name}
                    onChange={(e) => setFormData(prev => ({ ...prev, route_name: e.target.value }))}
                    required
                  />
                </div>
                
                <div className="form-group">
                  <label className="form-label">Start Location *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.start_location}
                    onChange={(e) => setFormData(prev => ({ ...prev, start_location: e.target.value }))}
                    required
                  />
                </div>
                
                <div className="form-group">
                  <label className="form-label">End Location *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.end_location}
                    onChange={(e) => setFormData(prev => ({ ...prev, end_location: e.target.value }))}
                    required
                  />
                </div>
                
                <div className="form-group">
                  <label className="form-label">Driver *</label>
                  <select
                    className="form-select"
                    value={formData.driver_id}
                    onChange={(e) => setFormData(prev => ({ ...prev, driver_id: e.target.value }))}
                    required
                  >
                    <option value="">Select Driver</option>
                    {drivers.map(driver => (
                      <option key={driver.id} value={driver.id}>
                        {driver.first_name} {driver.last_name}
                      </option>
                    ))}
                  </select>
                </div>
                
                <div className="form-group">
                  <label className="form-label">Vehicle *</label>
                  <select
                    className="form-select"
                    value={formData.vehicle_id}
                    onChange={(e) => setFormData(prev => ({ ...prev, vehicle_id: e.target.value }))}
                    required
                  >
                    <option value="">Select Vehicle</option>
                    {vehicles.map(vehicle => (
                      <option key={vehicle.id} value={vehicle.id}>
                        {vehicle.license_plate} - {vehicle.make} {vehicle.model}
                      </option>
                    ))}
                  </select>
                </div>
                
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-select"
                    value={formData.status || 'planned'}
                    onChange={(e) => setFormData(prev => ({ ...prev, status: e.target.value as any }))}
                  >
                    {ROUTE_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
                
                <div className="form-group">
                  <label className="form-label">Scheduled Start</label>
                  <input
                    type="datetime-local"
                    className="form-input"
                    value={formData.scheduled_start || ''}
                    onChange={(e) => setFormData(prev => ({ ...prev, scheduled_start: e.target.value || undefined }))}
                  />
                </div>
                
                <div className="form-group">
                  <label className="form-label">Estimated Duration (minutes)</label>
                  <input
                    type="number"
                    className="form-input"
                    value={formData.estimated_duration_minutes || ''}
                    onChange={(e) => setFormData(prev => ({ ...prev, estimated_duration_minutes: e.target.value ? Number(e.target.value) : undefined }))}
                    min="0"
                  />
                </div>
                
                <div className="form-group">
                  <label className="form-label">Distance (km)</label>
                  <input
                    type="number"
                    className="form-input"
                    step="0.1"
                    value={formData.distance_km || ''}
                    onChange={(e) => setFormData(prev => ({ ...prev, distance_km: e.target.value ? Number(e.target.value) : undefined }))}
                    min="0"
                  />
                </div>
                
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea
                    className="form-textarea"
                    value={formData.notes || ''}
                    onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value || undefined }))}
                    placeholder="Additional route information..."
                  />
                </div>
              </div>
              
              <div className="form-actions">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    setShowCreateModal(false)
                    setEditingRoute(null)
                  }}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingRoute ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('successfully') ? 'success' : 'error'}`}>
          {toast}
          <button onClick={() => setToast(null)} style={{ marginLeft: '12px' }}>×</button>
        </div>
      )}
    </div>
  )
}