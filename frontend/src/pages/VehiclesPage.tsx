import { useState, useEffect } from 'react'
import { get_vehicles, create_vehicle, update_vehicle, delete_vehicle } from '../api-client'
import DataTable from '../components/DataTable'
import type { VehicleResponse, VehicleRequest, VehicleListParams } from '../types'
import { VEHICLE_STATUS_OPTIONS, VEHICLE_TYPE_OPTIONS } from '../types'

function VehiclesPage() {
  const [vehicles, setVehicles] = useState<VehicleResponse[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const [filters, setFilters] = useState<VehicleListParams>({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [showModal, setShowModal] = useState(false)
  const [editingVehicle, setEditingVehicle] = useState<VehicleResponse | null>(null)
  const [form, setForm] = useState<VehicleRequest>({
    license_plate: '',
    make: '',
    model: '',
    year: new Date().getFullYear(),
    vehicle_type: 'car',
    capacity: 1,
    status: 'active'
  })

  const loadData = async (params: VehicleListParams = {}) => {
    try {
      setLoading(true)
      setError(null)
      const response = await get_vehicles({ ...params, page, page_size: pageSize })
      setVehicles(response.data)
      setTotal(response.total)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData(filters)
  }, [filters, page, pageSize])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleFilterChange = (key: keyof VehicleListParams, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value || undefined }))
    setPage(1)
  }

  const handleCreate = () => {
    setEditingVehicle(null)
    setForm({
      license_plate: '',
      make: '',
      model: '',
      year: new Date().getFullYear(),
      vehicle_type: 'car',
      capacity: 1,
      status: 'active'
    })
    setShowModal(true)
  }

  const handleEdit = (vehicle: VehicleResponse) => {
    setEditingVehicle(vehicle)
    setForm({
      license_plate: vehicle.license_plate,
      make: vehicle.make,
      model: vehicle.model,
      year: vehicle.year,
      vehicle_type: vehicle.vehicle_type,
      color: vehicle.color || '',
      capacity: vehicle.capacity,
      status: vehicle.status
    })
    setShowModal(true)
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
        setVehicles(prev => [created, ...prev])
        setToast('Vehicle created successfully')
      }
      setShowModal(false)
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleDelete = async (vehicle: VehicleResponse) => {
    if (!window.confirm('Are you sure you want to delete this vehicle?')) return
    try {
      await delete_vehicle(vehicle.id)
      setVehicles(prev => prev.filter(v => v.id !== vehicle.id))
      setToast('Vehicle deleted successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const getStatusBadge = (status: string) => {
    const baseClasses = 'badge'
    const statusClasses = {
      active: 'badge-active',
      maintenance: 'badge-maintenance',
      out_of_service: 'badge-out-of-service'
    }
    return `${baseClasses} ${statusClasses[status as keyof typeof statusClasses] || ''}`
  }

  const getVehicleTypeIcon = (type: string) => {
    const icons: Record<string, string> = {
      car: '🚗',
      van: '🚐',
      truck: '🚛',
      motorcycle: '🏍️'
    }
    return icons[type] || '🚗'
  }

  const columns = [
    { key: 'license_plate' as keyof VehicleResponse, header: 'License Plate' },
    { key: 'make' as keyof VehicleResponse, header: 'Make' },
    { key: 'model' as keyof VehicleResponse, header: 'Model' },
    { key: 'year' as keyof VehicleResponse, header: 'Year' },
    { 
      key: 'vehicle_type' as keyof VehicleResponse, 
      header: 'Type',
      render: (value: any) => (
        <span>
          <span className="vehicle-type-icon">{getVehicleTypeIcon(String(value))}</span>
          {String(value)}
        </span>
      )
    },
    { 
      key: 'status' as keyof VehicleResponse, 
      header: 'Status',
      render: (value: any) => <span className={getStatusBadge(String(value))}>{String(value)}</span>
    },
    { key: 'capacity' as keyof VehicleResponse, header: 'Capacity' },
    {
      key: 'id' as keyof VehicleResponse,
      header: 'Actions',
      render: (_: any, row: VehicleResponse) => (
        <div className="actions">
          <button className="btn btn-sm btn-secondary" onClick={() => handleEdit(row)}>
            ✏️ Edit
          </button>
          <button className="btn btn-sm btn-danger" onClick={() => handleDelete(row)}>
            🗑️ Delete
          </button>
        </div>
      )
    }
  ]

  if (loading) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Vehicles</h1>
        </div>
        <div className="loading">Loading vehicles...</div>
      </div>
    )
  }

  return (
    <div>
      {toast && (
        <div className={`toast ${toast.includes('Error') ? 'toast-error' : 'toast-success'}`}>
          {toast}
        </div>
      )}

      <div className="page-header">
        <h1 className="page-title">Vehicles</h1>
        <button className="btn btn-primary" onClick={handleCreate}>
          + Add Vehicle
        </button>
      </div>

      <div className="filters">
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
          <label className="filter-label">Vehicle Type</label>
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
      </div>

      {error && <div className="error">Error: {error}</div>}

      <div className="card">
        <DataTable 
          data={vehicles} 
          columns={columns} 
          emptyMessage="No vehicles found"
        />
        
        <div className="pagination">
          <div className="pagination-info">
            Showing {vehicles.length} of {total} vehicles
          </div>
          <div className="pagination-controls">
            <button 
              className="btn btn-secondary btn-sm"
              disabled={page <= 1}
              onClick={() => setPage(p => p - 1)}
            >
              Previous
            </button>
            <span>Page {page}</span>
            <button 
              className="btn btn-secondary btn-sm"
              disabled={vehicles.length < pageSize}
              onClick={() => setPage(p => p + 1)}
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {showModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">
                {editingVehicle ? 'Edit Vehicle' : 'Add Vehicle'}
              </h2>
            </div>
            <div className="modal-body">
              <form onSubmit={handleSubmit}>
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
                
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label">Make *</label>
                    <input 
                      type="text" 
                      className="form-input"
                      value={form.make}
                      onChange={(e) => setForm(prev => ({ ...prev, make: e.target.value }))}
                      required
                    />
                  </div>
                  
                  <div className="form-group">
                    <label className="form-label">Model *</label>
                    <input 
                      type="text" 
                      className="form-input"
                      value={form.model}
                      onChange={(e) => setForm(prev => ({ ...prev, model: e.target.value }))}
                      required
                    />
                  </div>
                </div>
                
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label">Year *</label>
                    <input 
                      type="number" 
                      min="1980"
                      max="2030"
                      className="form-input"
                      value={form.year}
                      onChange={(e) => setForm(prev => ({ ...prev, year: Number(e.target.value) }))}
                      required
                    />
                  </div>
                  
                  <div className="form-group">
                    <label className="form-label">Capacity *</label>
                    <input 
                      type="number" 
                      min="1"
                      max="50"
                      className="form-input"
                      value={form.capacity}
                      onChange={(e) => setForm(prev => ({ ...prev, capacity: Number(e.target.value) }))}
                      required
                    />
                  </div>
                </div>
                
                <div className="form-group">
                  <label className="form-label">Vehicle Type *</label>
                  <select 
                    className="form-input"
                    value={form.vehicle_type}
                    onChange={(e) => setForm(prev => ({ ...prev, vehicle_type: e.target.value as any }))}
                    required
                  >
                    {VEHICLE_TYPE_OPTIONS.map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>
                
                <div className="form-group">
                  <label className="form-label">Color</label>
                  <input 
                    type="text" 
                    className="form-input"
                    value={form.color || ''}
                    onChange={(e) => setForm(prev => ({ ...prev, color: e.target.value }))}
                  />
                </div>
                
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select 
                    className="form-input"
                    value={form.status}
                    onChange={(e) => setForm(prev => ({ ...prev, status: e.target.value as any }))}
                  >
                    {VEHICLE_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
                
                <div className="form-actions">
                  <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary">
                    {editingVehicle ? 'Update' : 'Create'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default VehiclesPage