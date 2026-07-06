import React, { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { 
  get_vehicles, 
  create_vehicle, 
  update_vehicle, 
  delete_vehicle 
} from '../api-client'
import type { 
  VehicleResponse, 
  VehicleListParams, 
  CreateVehicleInput,
  VehicleType,
  VehicleStatus,
  FuelType
} from '../types'
import { 
  VEHICLE_TYPE_OPTIONS, 
  VEHICLE_STATUS_OPTIONS, 
  FUEL_TYPE_OPTIONS 
} from '../types'

function VehiclesPage() {
  const [vehicles, setVehicles] = useState<VehicleResponse[]>([])
  const [loading, setLoading] = useState(false)
  const [filters, setFilters] = useState<VehicleListParams>({})
  const [showModal, setShowModal] = useState(false)
  const [editingVehicle, setEditingVehicle] = useState<VehicleResponse | null>(null)
  const [form, setForm] = useState<CreateVehicleInput>({
    license_plate: '',
    vehicle_type: 'van',
    vin: '',
    depot_id: '',
    status: 'active'
  })
  const [toast, setToast] = useState<string | null>(null)

  const loadVehicles = async (params: VehicleListParams = {}) => {
    setLoading(true)
    try {
      const response = await get_vehicles(params)
      setVehicles(response.items)
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadVehicles(filters)
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleFilterChange = (key: keyof VehicleListParams, value: string) => {
    setFilters(prev => ({
      ...prev,
      [key]: value || undefined
    }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      if (editingVehicle) {
        const updated = await update_vehicle(editingVehicle.id, form)
        setVehicles(prev => prev.map(v => v.id === updated.id ? updated : v))
        setToast('Vehicle updated successfully')
      } else {
        const created = await create_vehicle(form)
        setVehicles(prev => [...prev, created])
        setToast('Vehicle created successfully')
      }
      setShowModal(false)
      setEditingVehicle(null)
      setForm({
        license_plate: '',
        vehicle_type: 'van',
        vin: '',
        depot_id: '',
        status: 'active'
      })
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const handleEdit = (vehicle: VehicleResponse) => {
    setEditingVehicle(vehicle)
    setForm({
      license_plate: vehicle.license_plate,
      vehicle_type: vehicle.vehicle_type,
      vin: vehicle.vin,
      make: vehicle.make,
      model: vehicle.model,
      year: vehicle.year,
      capacity_kg: vehicle.capacity_kg,
      fuel_type: vehicle.fuel_type,
      status: vehicle.status,
      depot_id: vehicle.depot_id,
      notes: vehicle.notes
    })
    setShowModal(true)
  }

  const handleDelete = async (vehicle: VehicleResponse) => {
    if (window.confirm(`Delete vehicle ${vehicle.license_plate}?`)) {
      try {
        await delete_vehicle(vehicle.id)
        setVehicles(prev => prev.filter(v => v.id !== vehicle.id))
        setToast('Vehicle deleted successfully')
      } catch (error) {
        setToast((error as Error).message)
      }
    }
  }

  const formatStatus = (status: VehicleStatus) => {
    return (
      <span className={`status-pill status-${status}`}>
        {status.replace('_', ' ')}
      </span>
    )
  }

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString()
  }

  const getVehicleIcon = (type: VehicleType) => {
    const icons = { van: '🚐', truck: '🚛', motorcycle: '🏍️' }
    return icons[type] || '🚗'
  }

  const columns: Column<VehicleResponse>[] = [
    {
      key: 'license_plate',
      header: 'License Plate',
      render: (value, row) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span>{getVehicleIcon(row.vehicle_type)}</span>
          <strong>{value}</strong>
        </div>
      )
    },
    { key: 'vehicle_type', header: 'Type' },
    { key: 'make', header: 'Make' },
    { key: 'model', header: 'Model' },
    { 
      key: 'status', 
      header: 'Status', 
      render: (value) => formatStatus(value as VehicleStatus) 
    },
    { key: 'capacity_kg', header: 'Capacity (kg)' },
    { key: 'fuel_type', header: 'Fuel Type' },
    { 
      key: 'created_at', 
      header: 'Created', 
      render: (value) => formatDate(value as string) 
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Vehicles</h1>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input
            type="text"
            className="input"
            placeholder="Search vehicles..."
            value={filters.search || ''}
            onChange={(e) => handleFilterChange('search', e.target.value)}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Type</label>
          <select
            className="select"
            value={filters.vehicle_type || ''}
            onChange={(e) => handleFilterChange('vehicle_type', e.target.value)}
          >
            <option value="">All Types</option>
            {VEHICLE_TYPE_OPTIONS.map(type => (
              <option key={type} value={type}>{type}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="select"
            value={filters.status || ''}
            onChange={(e) => handleFilterChange('status', e.target.value)}
          >
            <option value="">All Statuses</option>
            {VEHICLE_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Depot ID</label>
          <input
            type="text"
            className="input"
            placeholder="Depot ID..."
            value={filters.depot_id || ''}
            onChange={(e) => handleFilterChange('depot_id', e.target.value)}
          />
        </div>
      </div>

      <div className="actions">
        <button 
          className="btn btn-primary"
          onClick={() => {
            setEditingVehicle(null)
            setForm({
              license_plate: '',
              vehicle_type: 'van',
              vin: '',
              depot_id: '',
              status: 'active'
            })
            setShowModal(true)
          }}
        >
          ➕ Add Vehicle
        </button>
        <button 
          className="btn btn-secondary"
          onClick={() => loadVehicles(filters)}
        >
          🔄 Refresh
        </button>
      </div>

      <DataTable
        data={vehicles}
        columns={columns}
        onEdit={handleEdit}
        onDelete={handleDelete}
        loading={loading}
      />

      {showModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">
                {editingVehicle ? 'Edit Vehicle' : 'Add Vehicle'}
              </h2>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">License Plate *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.license_plate}
                    onChange={(e) => setForm(prev => ({ ...prev, license_plate: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Vehicle Type *</label>
                  <select
                    className="form-select"
                    value={form.vehicle_type}
                    onChange={(e) => setForm(prev => ({ ...prev, vehicle_type: e.target.value as VehicleType }))}
                    required
                  >
                    {VEHICLE_TYPE_OPTIONS.map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">VIN *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.vin}
                    onChange={(e) => setForm(prev => ({ ...prev, vin: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Make</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.make || ''}
                    onChange={(e) => setForm(prev => ({ ...prev, make: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Model</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.model || ''}
                    onChange={(e) => setForm(prev => ({ ...prev, model: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Year</label>
                  <input
                    type="number"
                    className="form-input"
                    value={form.year || ''}
                    onChange={(e) => setForm(prev => ({ ...prev, year: Number(e.target.value) || undefined }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Capacity (kg)</label>
                  <input
                    type="number"
                    className="form-input"
                    value={form.capacity_kg || ''}
                    onChange={(e) => setForm(prev => ({ ...prev, capacity_kg: Number(e.target.value) || undefined }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Fuel Type</label>
                  <select
                    className="form-select"
                    value={form.fuel_type || ''}
                    onChange={(e) => setForm(prev => ({ ...prev, fuel_type: e.target.value as FuelType || undefined }))}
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
                    value={form.status || 'active'}
                    onChange={(e) => setForm(prev => ({ ...prev, status: e.target.value as VehicleStatus }))}
                  >
                    {VEHICLE_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Depot ID *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.depot_id}
                    onChange={(e) => setForm(prev => ({ ...prev, depot_id: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea
                    className="form-textarea"
                    value={form.notes || ''}
                    onChange={(e) => setForm(prev => ({ ...prev, notes: e.target.value }))}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button 
                  type="button" 
                  className="btn btn-secondary"
                  onClick={() => setShowModal(false)}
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
        <div className={`toast ${toast.includes('success') ? 'success' : 'error'}`}>
          {toast}
        </div>
      )}
    </div>
  )
}

export default VehiclesPage