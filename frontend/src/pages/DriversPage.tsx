import { useState, useEffect } from 'react'
import { get_drivers, create_driver, update_driver, delete_driver, get_vehicles } from '../api-client'
import DataTable from '../components/DataTable'
import type { DriverResponse, DriverRequest, DriverListParams, VehicleResponse } from '../types'
import { DRIVER_STATUS_OPTIONS, VEHICLE_TYPE_OPTIONS } from '../types'

function DriversPage() {
  const [drivers, setDrivers] = useState<DriverResponse[]>([])
  const [vehicles, setVehicles] = useState<VehicleResponse[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const [filters, setFilters] = useState<DriverListParams>({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [showModal, setShowModal] = useState(false)
  const [editingDriver, setEditingDriver] = useState<DriverResponse | null>(null)
  const [form, setForm] = useState<DriverRequest>({
    name: '',
    phone: '',
    license_number: '',
    vehicle_id: '',
    status: 'active'
  })

  const loadData = async (params: DriverListParams = {}) => {
    try {
      setLoading(true)
      setError(null)
      const [driversResponse, vehiclesResponse] = await Promise.all([
        get_drivers({ ...params, page, page_size: pageSize }),
        get_vehicles({})
      ])
      setDrivers(driversResponse.data)
      setTotal(driversResponse.total)
      setVehicles(vehiclesResponse.data)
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

  const handleFilterChange = (key: keyof DriverListParams, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value || undefined }))
    setPage(1)
  }

  const handleCreate = () => {
    setEditingDriver(null)
    setForm({
      name: '',
      phone: '',
      license_number: '',
      vehicle_id: '',
      status: 'active'
    })
    setShowModal(true)
  }

  const handleEdit = (driver: DriverResponse) => {
    setEditingDriver(driver)
    setForm({
      name: driver.name,
      phone: driver.phone,
      email: driver.email || '',
      license_number: driver.license_number,
      vehicle_id: driver.vehicle_id,
      status: driver.status,
      current_lat: driver.current_lat,
      current_lng: driver.current_lng
    })
    setShowModal(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      if (editingDriver) {
        const updated = await update_driver(editingDriver.id, form)
        setDrivers(prev => prev.map(d => d.id === updated.id ? updated : d))
        setToast('Driver updated successfully')
      } else {
        const created = await create_driver(form)
        setDrivers(prev => [created, ...prev])
        setToast('Driver created successfully')
      }
      setShowModal(false)
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleDelete = async (driver: DriverResponse) => {
    if (!window.confirm('Are you sure you want to delete this driver?')) return
    try {
      await delete_driver(driver.id)
      setDrivers(prev => prev.filter(d => d.id !== driver.id))
      setToast('Driver deleted successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const getStatusBadge = (status: string) => {
    const baseClasses = 'badge'
    const statusClasses = {
      active: 'badge-active',
      inactive: 'badge-inactive',
      available: 'badge-available',
      busy: 'badge-busy',
      offline: 'badge-offline'
    }
    return `${baseClasses} ${statusClasses[status as keyof typeof statusClasses] || ''}`
  }

  const getVehicleLicensePlate = (vehicleId: string) => {
    const vehicle = vehicles.find(v => v.id === vehicleId)
    return vehicle ? vehicle.license_plate : 'N/A'
  }

  const renderRating = (rating: number) => {
    if (!rating) return <span className="rating">No rating</span>
    const stars = Math.floor(rating)
    const decimal = rating - stars
    
    return (
      <div className="rating">
        {Array.from({ length: 5 }).map((_, i) => (
          <span key={i} className={i < stars ? 'star' : 'star-empty'}>★</span>
        ))}
        <span>{rating.toFixed(1)}</span>
      </div>
    )
  }

  const columns = [
    { key: 'driver_number' as keyof DriverResponse, header: 'Driver #' },
    { key: 'name' as keyof DriverResponse, header: 'Name' },
    { key: 'phone' as keyof DriverResponse, header: 'Phone' },
    { 
      key: 'vehicle_id' as keyof DriverResponse, 
      header: 'Vehicle',
      render: (value: any) => getVehicleLicensePlate(String(value))
    },
    { 
      key: 'status' as keyof DriverResponse, 
      header: 'Status',
      render: (value: any) => <span className={getStatusBadge(String(value))}>{String(value)}</span>
    },
    { 
      key: 'rating' as keyof DriverResponse, 
      header: 'Rating',
      render: (value: any) => renderRating(Number(value))
    },
    { key: 'total_trips' as keyof DriverResponse, header: 'Total Trips' },
    {
      key: 'id' as keyof DriverResponse,
      header: 'Actions',
      render: (_: any, row: DriverResponse) => (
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
          <h1 className="page-title">Drivers</h1>
        </div>
        <div className="loading">Loading drivers...</div>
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
        <h1 className="page-title">Drivers</h1>
        <button className="btn btn-primary" onClick={handleCreate}>
          + Add Driver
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
            {DRIVER_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
      </div>

      {error && <div className="error">Error: {error}</div>}

      <div className="card">
        <DataTable 
          data={drivers} 
          columns={columns} 
          emptyMessage="No drivers found"
        />
        
        <div className="pagination">
          <div className="pagination-info">
            Showing {drivers.length} of {total} drivers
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
              disabled={drivers.length < pageSize}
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
                {editingDriver ? 'Edit Driver' : 'Add Driver'}
              </h2>
            </div>
            <div className="modal-body">
              <form onSubmit={handleSubmit}>
                <div className="form-group">
                  <label className="form-label">Name *</label>
                  <input 
                    type="text" 
                    className="form-input"
                    value={form.name}
                    onChange={(e) => setForm(prev => ({ ...prev, name: e.target.value }))}
                    required
                  />
                </div>
                
                <div className="form-group">
                  <label className="form-label">Phone *</label>
                  <input 
                    type="tel" 
                    className="form-input"
                    value={form.phone}
                    onChange={(e) => setForm(prev => ({ ...prev, phone: e.target.value }))}
                    required
                  />
                </div>
                
                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input 
                    type="email" 
                    className="form-input"
                    value={form.email || ''}
                    onChange={(e) => setForm(prev => ({ ...prev, email: e.target.value }))}
                  />
                </div>
                
                <div className="form-group">
                  <label className="form-label">License Number *</label>
                  <input 
                    type="text" 
                    className="form-input"
                    value={form.license_number}
                    onChange={(e) => setForm(prev => ({ ...prev, license_number: e.target.value }))}
                    required
                  />
                </div>
                
                <div className="form-group">
                  <label className="form-label">Vehicle *</label>
                  <select 
                    className="form-input"
                    value={form.vehicle_id}
                    onChange={(e) => setForm(prev => ({ ...prev, vehicle_id: e.target.value }))}
                    required
                  >
                    <option value="">Select a vehicle</option>
                    {vehicles.filter(v => v.status === 'active').map(vehicle => (
                      <option key={vehicle.id} value={vehicle.id}>
                        {vehicle.license_plate} - {vehicle.make} {vehicle.model}
                      </option>
                    ))}
                  </select>
                </div>
                
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select 
                    className="form-input"
                    value={form.status}
                    onChange={(e) => setForm(prev => ({ ...prev, status: e.target.value as any }))}
                  >
                    {DRIVER_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
                
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label">Current Latitude</label>
                    <input 
                      type="number" 
                      step="any"
                      className="form-input"
                      value={form.current_lat || ''}
                      onChange={(e) => setForm(prev => ({ ...prev, current_lat: Number(e.target.value) || undefined }))}
                    />
                  </div>
                  
                  <div className="form-group">
                    <label className="form-label">Current Longitude</label>
                    <input 
                      type="number" 
                      step="any"
                      className="form-input"
                      value={form.current_lng || ''}
                      onChange={(e) => setForm(prev => ({ ...prev, current_lng: Number(e.target.value) || undefined }))}
                    />
                  </div>
                </div>
                
                <div className="form-actions">
                  <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary">
                    {editingDriver ? 'Update' : 'Create'}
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

export default DriversPage