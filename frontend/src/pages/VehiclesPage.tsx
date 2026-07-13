import { useState, useEffect } from 'react'
import { get_vehicles, create_vehicle, update_vehicle, delete_vehicle } from '../api-client'
import type { VehicleResponse, VehicleRequest, VehicleListParams } from '../types'
import { VEHICLE_TYPE_OPTIONS, FUEL_TYPE_OPTIONS, VEHICLE_STATUS_OPTIONS } from '../types'
import DataTable, { Column } from '../components/DataTable'

export default function VehiclesPage() {
  const [vehicles, setVehicles] = useState<VehicleResponse[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [editingVehicle, setEditingVehicle] = useState<VehicleResponse | null>(null)
  const [filters, setFilters] = useState<VehicleListParams>({})
  const [toast, setToast] = useState<string | null>(null)

  const [formData, setFormData] = useState<VehicleRequest>({
    license_plate: '',
    make: '',
    model: '',
    year: new Date().getFullYear(),
    vehicle_type: 'truck',
    capacity_kg: 0,
    fuel_type: 'diesel',
    status: 'active',
    current_mileage: 0
  })

  const loadVehicles = async (params: VehicleListParams = {}) => {
    setLoading(true)
    try {
      const response = await get_vehicles(params)
      setVehicles(response.items)
      setError(null)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadVehicles(filters)
  }, [filters])

  const handleFilterChange = (key: keyof VehicleListParams, value: string) => {
    setFilters(prev => ({
      ...prev,
      [key]: value === '' ? undefined : value
    }))
  }

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newVehicle = await create_vehicle(formData)
      setVehicles(prev => [newVehicle, ...prev])
      setShowCreateModal(false)
      setFormData({
        license_plate: '',
        make: '',
        model: '',
        year: new Date().getFullYear(),
        vehicle_type: 'truck',
        capacity_kg: 0,
        fuel_type: 'diesel',
        status: 'active',
        current_mileage: 0
      })
      setToast('Vehicle created successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingVehicle) return
    try {
      const updatedVehicle = await update_vehicle(editingVehicle.id, formData)
      setVehicles(prev => prev.map(v => v.id === editingVehicle.id ? updatedVehicle : v))
      setEditingVehicle(null)
      setToast('Vehicle updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this vehicle?')) return
    try {
      await delete_vehicle(id)
      setVehicles(prev => prev.filter(v => v.id !== id))
      setToast('Vehicle deleted successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleEdit = (vehicle: VehicleResponse) => {
    setFormData({
      license_plate: vehicle.license_plate,
      make: vehicle.make,
      model: vehicle.model,
      year: vehicle.year,
      vehicle_type: vehicle.vehicle_type,
      capacity_kg: vehicle.capacity_kg,
      fuel_type: vehicle.fuel_type,
      status: vehicle.status,
      current_mileage: vehicle.current_mileage
    })
    setEditingVehicle(vehicle)
  }

  const columns: Column<VehicleResponse>[] = [
    { key: 'license_plate', header: 'License Plate' },
    { key: 'make', header: 'Make' },
    { key: 'model', header: 'Model' },
    { key: 'year', header: 'Year' },
    { 
      key: 'vehicle_type', 
      header: 'Type',
      render: (value) => <span style={{ textTransform: 'capitalize' }}>{String(value)}</span>
    },
    { 
      key: 'status', 
      header: 'Status',
      render: (value) => <span className={`status-pill status-${value}`}>{String(value)}</span>
    },
    { 
      key: 'capacity_kg', 
      header: 'Capacity (kg)',
      render: (value) => Number(value).toLocaleString()
    },
    { 
      key: 'current_mileage', 
      header: 'Mileage',
      render: (value) => Number(value).toLocaleString()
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
        <h1 className="page-title">Vehicles</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          + Add Vehicle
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
              {VEHICLE_STATUS_OPTIONS.map(status => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </div>
          
          <div className="filter-group">
            <label className="filter-label">Vehicle Type</label>
            <select 
              className="filter-select"
              value={filters.vehicle_type || ''}
              onChange={(e) => handleFilterChange('vehicle_type', e.target.value)}
            >
              <option value="">All</option>
              {VEHICLE_TYPE_OPTIONS.map(type => (
                <option key={type} value={type}>{type}</option>
              ))}
            </select>
          </div>
          
          <div className="filter-group">
            <label className="filter-label">Search</label>
            <input
              type="text"
              className="filter-input"
              placeholder="Search vehicles..."
              value={filters.search || ''}
              onChange={(e) => handleFilterChange('search', e.target.value)}
            />
          </div>
          
          <button className="btn btn-secondary" onClick={() => loadVehicles(filters)}>
            🔄 Refresh
          </button>
        </div>

        {loading && <div className="loading-spinner"></div>}
        {error && <div className="toast error">{error}</div>}
        
        <DataTable data={vehicles} columns={columns} />
      </div>

      {(showCreateModal || editingVehicle) && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">
                {editingVehicle ? 'Edit Vehicle' : 'Create Vehicle'}
              </h2>
              <button 
                className="modal-close"
                onClick={() => {
                  setShowCreateModal(false)
                  setEditingVehicle(null)
                }}
              >
                ×
              </button>
            </div>
            
            <form onSubmit={editingVehicle ? handleEditSubmit : handleCreateSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">License Plate *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.license_plate}
                    onChange={(e) => setFormData(prev => ({ ...prev, license_plate: e.target.value }))}
                    required
                  />
                </div>
                
                <div className="form-group">
                  <label className="form-label">Make *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.make}
                    onChange={(e) => setFormData(prev => ({ ...prev, make: e.target.value }))}
                    required
                  />
                </div>
                
                <div className="form-group">
                  <label className="form-label">Model *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.model}
                    onChange={(e) => setFormData(prev => ({ ...prev, model: e.target.value }))}
                    required
                  />
                </div>
                
                <div className="form-group">
                  <label className="form-label">Year *</label>
                  <input
                    type="number"
                    className="form-input"
                    value={formData.year}
                    onChange={(e) => setFormData(prev => ({ ...prev, year: Number(e.target.value) }))}
                    min="1900"
                    max="2030"
                    required
                  />
                </div>
                
                <div className="form-group">
                  <label className="form-label">Vehicle Type *</label>
                  <select
                    className="form-select"
                    value={formData.vehicle_type}
                    onChange={(e) => setFormData(prev => ({ ...prev, vehicle_type: e.target.value as any }))}
                    required
                  >
                    {VEHICLE_TYPE_OPTIONS.map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>
                
                <div className="form-group">
                  <label className="form-label">Capacity (kg) *</label>
                  <input
                    type="number"
                    className="form-input"
                    value={formData.capacity_kg}
                    onChange={(e) => setFormData(prev => ({ ...prev, capacity_kg: Number(e.target.value) }))}
                    min="0"
                    required
                  />
                </div>
                
                <div className="form-group">
                  <label className="form-label">Fuel Type</label>
                  <select
                    className="form-select"
                    value={formData.fuel_type || ''}
                    onChange={(e) => setFormData(prev => ({ ...prev, fuel_type: e.target.value as any || undefined }))}
                  >
                    <option value="">Select fuel type</option>
                    {FUEL_TYPE_OPTIONS.map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>
                
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-select"
                    value={formData.status || 'active'}
                    onChange={(e) => setFormData(prev => ({ ...prev, status: e.target.value as any }))}
                  >
                    {VEHICLE_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
                
                <div className="form-group">
                  <label className="form-label">Current Mileage</label>
                  <input
                    type="number"
                    className="form-input"
                    value={formData.current_mileage || 0}
                    onChange={(e) => setFormData(prev => ({ ...prev, current_mileage: Number(e.target.value) }))}
                    min="0"
                  />
                </div>
              </div>
              
              <div className="form-actions">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    setShowCreateModal(false)
                    setEditingVehicle(null)
                  }}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingVehicle ? 'Update' : 'Create'}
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