import { useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import DataTable from '../components/DataTable'
import { get_vehicles, create_vehicle, update_vehicle, delete_vehicle } from '../api-client'
import type { VehicleResponse, VehicleCreateRequest, VehicleUpdateRequest, VehicleListParams } from '../types'
import { VEHICLE_TYPE_OPTIONS, VEHICLE_STATUS_OPTIONS } from '../types'

export default function VehiclesPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const [vehicles, setVehicles] = useState<VehicleResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filters, setFilters] = useState<VehicleListParams>({})
  const [createModalOpen, setCreateModalOpen] = useState(false)
  const [editModalOpen, setEditModalOpen] = useState(false)
  const [editingVehicle, setEditingVehicle] = useState<VehicleResponse | null>(null)
  const [createForm, setCreateForm] = useState<VehicleCreateRequest>({
    license_plate: '',
    vehicle_type: 'bus',
    capacity: 1,
    make: '',
    model: '',
    year: new Date().getFullYear(),
    accessibility_features: false,
    gps_enabled: true,
    status: 'active'
  })
  const [editForm, setEditForm] = useState<VehicleUpdateRequest>({})
  const [toast, setToast] = useState<string | null>(null)

  useEffect(() => {
    const params = new URLSearchParams(location.search)
    const initialFilters: VehicleListParams = {}
    const status = params.get('status')
    if (status && VEHICLE_STATUS_OPTIONS.includes(status as any)) {
      initialFilters.status = status as any
    }
    setFilters(initialFilters)
  }, [location.search])

  useEffect(() => {
    const loadVehicles = async () => {
      try {
        setLoading(true)
        const data = await get_vehicles(filters)
        setVehicles(data.data)
      } catch (err) {
        setError((err as Error).message)
      } finally {
        setLoading(false)
      }
    }

    loadVehicles()
  }, [filters])

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newVehicle = await create_vehicle(createForm)
      setVehicles([...vehicles, newVehicle])
      setCreateModalOpen(false)
      setCreateForm({
        license_plate: '',
        vehicle_type: 'bus',
        capacity: 1,
        make: '',
        model: '',
        year: new Date().getFullYear(),
        accessibility_features: false,
        gps_enabled: true,
        status: 'active'
      })
      setToast('Vehicle created successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleEdit = (vehicle: VehicleResponse) => {
    setEditingVehicle(vehicle)
    setEditForm({
      license_plate: vehicle.license_plate,
      vehicle_type: vehicle.vehicle_type,
      capacity: vehicle.capacity,
      make: vehicle.make,
      model: vehicle.model,
      year: vehicle.year,
      vin: vehicle.vin || undefined,
      accessibility_features: vehicle.accessibility_features,
      gps_enabled: vehicle.gps_enabled,
      status: vehicle.status
    })
    setEditModalOpen(true)
  }

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingVehicle) return
    try {
      const updated = await update_vehicle(editingVehicle.id, editForm)
      setVehicles(vehicles.map(v => v.id === updated.id ? updated : v))
      setEditModalOpen(false)
      setEditingVehicle(null)
      setToast('Vehicle updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleDelete = async (vehicle: VehicleResponse) => {
    if (!window.confirm('Are you sure you want to delete this vehicle?')) return
    try {
      await delete_vehicle(vehicle.id)
      setVehicles(vehicles.filter(v => v.id !== vehicle.id))
      setToast('Vehicle deleted successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleStatusUpdate = async (vehicle: VehicleResponse, status: string) => {
    try {
      const updated = await update_vehicle(vehicle.id, { status: status as any })
      setVehicles(vehicles.map(v => v.id === updated.id ? updated : v))
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const columns = [
    { key: 'license_plate' as keyof VehicleResponse, header: 'License Plate' },
    { key: 'vehicle_type' as keyof VehicleResponse, header: 'Type' },
    { key: 'make' as keyof VehicleResponse, header: 'Make' },
    { key: 'model' as keyof VehicleResponse, header: 'Model' },
    { key: 'year' as keyof VehicleResponse, header: 'Year' },
    { key: 'capacity' as keyof VehicleResponse, header: 'Capacity' },
    {
      key: 'accessibility_features' as keyof VehicleResponse,
      header: 'Accessibility',
      render: (value: any) => value ? <span className="accessibility-icon">♿</span> : ''
    },
    {
      key: 'status' as keyof VehicleResponse,
      header: 'Status',
      render: (value: any, row: VehicleResponse) => (
        <select
          className={`pill pill-${value}`}
          value={value}
          onChange={e => handleStatusUpdate(row, e.target.value)}
        >
          {VEHICLE_STATUS_OPTIONS.map(status => (
            <option key={status} value={status}>{status}</option>
          ))}
        </select>
      )
    },
    {
      key: 'id' as keyof VehicleResponse,
      header: 'Actions',
      render: (_value: any, row: VehicleResponse) => (
        <div className="table-actions">
          <button className="btn btn-secondary btn-icon" onClick={() => navigate(`/vehicles/${row.id}`)}>
            👁
          </button>
          <button className="btn btn-secondary btn-icon" onClick={() => handleEdit(row)}>
            ✏️
          </button>
          <button className="btn btn-danger btn-icon" onClick={() => handleDelete(row)}>
            🗑
          </button>
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Vehicles</h3>
          <button className="btn btn-primary" onClick={() => setCreateModalOpen(true)}>
            + Add Vehicle
          </button>
        </div>
        
        <div className="card-content">
          <div className="filters">
            <div className="filter-group">
              <label className="filter-label">Vehicle Type</label>
              <select
                className="select"
                value={filters.vehicle_type || ''}
                onChange={e => setFilters({ ...filters, vehicle_type: e.target.value as any || undefined })}
              >
                <option value="">All types</option>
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
                onChange={e => setFilters({ ...filters, status: e.target.value as any || undefined })}
              >
                <option value="">All statuses</option>
                {VEHICLE_STATUS_OPTIONS.map(status => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </select>
            </div>
          </div>

          {error && <div className="error">{error}</div>}
          
          <DataTable
            data={vehicles}
            columns={columns}
            loading={loading}
            emptyMessage="No vehicles found"
          />
        </div>
      </div>

      {createModalOpen && (
        <div className="modal-overlay" onClick={() => setCreateModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Create Vehicle</h3>
              <button className="btn btn-secondary" onClick={() => setCreateModalOpen(false)}>×</button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="modal-content">
                <div className="form-group">
                  <label className="form-label">License Plate *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.license_plate}
                    onChange={e => setCreateForm({ ...createForm, license_plate: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Vehicle Type *</label>
                  <select
                    className="form-select"
                    value={createForm.vehicle_type}
                    onChange={e => setCreateForm({ ...createForm, vehicle_type: e.target.value as any })}
                    required
                  >
                    {VEHICLE_TYPE_OPTIONS.map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Capacity *</label>
                  <input
                    type="number"
                    min="1"
                    max="100"
                    className="form-input"
                    value={createForm.capacity}
                    onChange={e => setCreateForm({ ...createForm, capacity: Number(e.target.value) })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Make *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.make}
                    onChange={e => setCreateForm({ ...createForm, make: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Model *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.model}
                    onChange={e => setCreateForm({ ...createForm, model: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Year *</label>
                  <input
                    type="number"
                    min="1990"
                    max="2030"
                    className="form-input"
                    value={createForm.year}
                    onChange={e => setCreateForm({ ...createForm, year: Number(e.target.value) })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">VIN</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.vin || ''}
                    onChange={e => setCreateForm({ ...createForm, vin: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-checkbox-label">
                    <input
                      type="checkbox"
                      className="form-checkbox"
                      checked={createForm.accessibility_features}
                      onChange={e => setCreateForm({ ...createForm, accessibility_features: e.target.checked })}
                    />
                    Accessibility Features
                  </label>
                </div>
                <div className="form-group">
                  <label className="form-checkbox-label">
                    <input
                      type="checkbox"
                      className="form-checkbox"
                      checked={createForm.gps_enabled}
                      onChange={e => setCreateForm({ ...createForm, gps_enabled: e.target.checked })}
                    />
                    GPS Enabled
                  </label>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-select"
                    value={createForm.status}
                    onChange={e => setCreateForm({ ...createForm, status: e.target.value as any })}
                  >
                    {VEHICLE_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setCreateModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create Vehicle
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {editModalOpen && (
        <div className="modal-overlay" onClick={() => setEditModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Vehicle</h3>
              <button className="btn btn-secondary" onClick={() => setEditModalOpen(false)}>×</button>
            </div>
            <form onSubmit={handleUpdate}>
              <div className="modal-content">
                <div className="form-group">
                  <label className="form-label">License Plate *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.license_plate || ''}
                    onChange={e => setEditForm({ ...editForm, license_plate: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Vehicle Type *</label>
                  <select
                    className="form-select"
                    value={editForm.vehicle_type || ''}
                    onChange={e => setEditForm({ ...editForm, vehicle_type: e.target.value as any })}
                    required
                  >
                    <option value="">Select type</option>
                    {VEHICLE_TYPE_OPTIONS.map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Capacity *</label>
                  <input
                    type="number"
                    min="1"
                    max="100"
                    className="form-input"
                    value={editForm.capacity || ''}
                    onChange={e => setEditForm({ ...editForm, capacity: Number(e.target.value) })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Make *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.make || ''}
                    onChange={e => setEditForm({ ...editForm, make: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Model *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.model || ''}
                    onChange={e => setEditForm({ ...editForm, model: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Year *</label>
                  <input
                    type="number"
                    min="1990"
                    max="2030"
                    className="form-input"
                    value={editForm.year || ''}
                    onChange={e => setEditForm({ ...editForm, year: Number(e.target.value) })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">VIN</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.vin || ''}
                    onChange={e => setEditForm({ ...editForm, vin: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-checkbox-label">
                    <input
                      type="checkbox"
                      className="form-checkbox"
                      checked={editForm.accessibility_features || false}
                      onChange={e => setEditForm({ ...editForm, accessibility_features: e.target.checked })}
                    />
                    Accessibility Features
                  </label>
                </div>
                <div className="form-group">
                  <label className="form-checkbox-label">
                    <input
                      type="checkbox"
                      className="form-checkbox"
                      checked={editForm.gps_enabled || false}
                      onChange={e => setEditForm({ ...editForm, gps_enabled: e.target.checked })}
                    />
                    GPS Enabled
                  </label>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-select"
                    value={editForm.status || ''}
                    onChange={e => setEditForm({ ...editForm, status: e.target.value as any })}
                  >
                    {VEHICLE_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setEditModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update Vehicle
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('successfully') ? 'success' : 'error'}`}>
          {toast}
          <button onClick={() => setToast(null)} style={{ marginLeft: '1rem', background: 'none', border: 'none' }}>×</button>
        </div>
      )}
    </div>
  )
}