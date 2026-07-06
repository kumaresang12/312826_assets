import React, { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { 
  get_deliveries, 
  create_delivery, 
  update_delivery, 
  delete_delivery,
  get_drivers,
  get_vehicles
} from '../api-client'
import type { 
  DeliveryResponse, 
  DeliveryListParams, 
  CreateDeliveryInput,
  DeliveryStatus,
  DriverResponse,
  VehicleResponse
} from '../types'
import { DELIVERY_STATUS_OPTIONS } from '../types'

function DeliveriesPage() {
  const [deliveries, setDeliveries] = useState<DeliveryResponse[]>([])
  const [drivers, setDrivers] = useState<DriverResponse[]>([])
  const [vehicles, setVehicles] = useState<VehicleResponse[]>([])
  const [loading, setLoading] = useState(false)
  const [filters, setFilters] = useState<DeliveryListParams>({})
  const [showModal, setShowModal] = useState(false)
  const [editingDelivery, setEditingDelivery] = useState<DeliveryResponse | null>(null)
  const [form, setForm] = useState<CreateDeliveryInput>({
    customer_name: '',
    delivery_address: '',
    delivery_date: '',
    status: 'pending'
  })
  const [toast, setToast] = useState<string | null>(null)

  const loadDeliveries = async (params: DeliveryListParams = {}) => {
    setLoading(true)
    try {
      const response = await get_deliveries(params)
      setDeliveries(response.items)
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadDropdownData = async () => {
    try {
      const [driversRes, vehiclesRes] = await Promise.all([
        get_drivers({ page_size: 100 }),
        get_vehicles({ page_size: 100 })
      ])
      setDrivers(driversRes.items)
      setVehicles(vehiclesRes.items)
    } catch (error) {
      console.error('Failed to load dropdown data:', error)
    }
  }

  useEffect(() => {
    loadDeliveries(filters)
  }, [filters])

  useEffect(() => {
    loadDropdownData()
  }, [])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleFilterChange = (key: keyof DeliveryListParams, value: string) => {
    setFilters(prev => ({
      ...prev,
      [key]: value || undefined
    }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      if (editingDelivery) {
        const updated = await update_delivery(editingDelivery.id, form)
        setDeliveries(prev => prev.map(d => d.id === updated.id ? updated : d))
        setToast('Delivery updated successfully')
      } else {
        const created = await create_delivery(form)
        setDeliveries(prev => [...prev, created])
        setToast('Delivery created successfully')
      }
      setShowModal(false)
      setEditingDelivery(null)
      setForm({
        customer_name: '',
        delivery_address: '',
        delivery_date: '',
        status: 'pending'
      })
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const handleEdit = (delivery: DeliveryResponse) => {
    setEditingDelivery(delivery)
    setForm({
      customer_name: delivery.customer_name,
      customer_phone: delivery.customer_phone,
      delivery_address: delivery.delivery_address,
      delivery_city: delivery.delivery_city,
      delivery_postal_code: delivery.delivery_postal_code,
      delivery_date: delivery.delivery_date,
      time_window_start: delivery.time_window_start,
      time_window_end: delivery.time_window_end,
      package_count: delivery.package_count,
      weight_kg: delivery.weight_kg,
      special_instructions: delivery.special_instructions,
      driver_id: delivery.driver_id,
      vehicle_id: delivery.vehicle_id,
      status: delivery.status
    })
    setShowModal(true)
  }

  const handleDelete = async (delivery: DeliveryResponse) => {
    if (window.confirm(`Delete delivery ${delivery.delivery_number}?`)) {
      try {
        await delete_delivery(delivery.id)
        setDeliveries(prev => prev.filter(d => d.id !== delivery.id))
        setToast('Delivery deleted successfully')
      } catch (error) {
        setToast((error as Error).message)
      }
    }
  }

  const formatStatus = (status: DeliveryStatus) => {
    return (
      <span className={`status-pill status-${status}`}>
        {status.replace('_', ' ')}
      </span>
    )
  }

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString()
  }

  const getDriverName = (driverId: string | undefined) => {
    const driver = drivers.find(d => d.id === driverId)
    return driver ? driver.name : 'Unassigned'
  }

  const getVehiclePlate = (vehicleId: string | undefined) => {
    const vehicle = vehicles.find(v => v.id === vehicleId)
    return vehicle ? vehicle.license_plate : 'Unassigned'
  }

  const columns: Column<DeliveryResponse>[] = [
    { 
      key: 'delivery_number', 
      header: 'Delivery #',
      render: (value) => <strong>{value}</strong>
    },
    { key: 'customer_name', header: 'Customer' },
    { key: 'delivery_address', header: 'Address' },
    { 
      key: 'delivery_date', 
      header: 'Delivery Date', 
      render: (value) => formatDate(value as string) 
    },
    { 
      key: 'status', 
      header: 'Status', 
      render: (value) => formatStatus(value as DeliveryStatus) 
    },
    { 
      key: 'driver_id', 
      header: 'Driver', 
      render: (value) => getDriverName(value as string) 
    },
    { 
      key: 'vehicle_id', 
      header: 'Vehicle', 
      render: (value) => getVehiclePlate(value as string) 
    },
    { 
      key: 'created_at', 
      header: 'Created', 
      render: (value) => formatDate(value as string) 
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Deliveries</h1>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input
            type="text"
            className="input"
            placeholder="Search deliveries..."
            value={filters.search || ''}
            onChange={(e) => handleFilterChange('search', e.target.value)}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="select"
            value={filters.status || ''}
            onChange={(e) => handleFilterChange('status', e.target.value)}
          >
            <option value="">All Statuses</option>
            {DELIVERY_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status.replace('_', ' ')}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Driver</label>
          <select
            className="select"
            value={filters.driver_id || ''}
            onChange={(e) => handleFilterChange('driver_id', e.target.value)}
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
            className="select"
            value={filters.vehicle_id || ''}
            onChange={(e) => handleFilterChange('vehicle_id', e.target.value)}
          >
            <option value="">All Vehicles</option>
            {vehicles.map(vehicle => (
              <option key={vehicle.id} value={vehicle.id}>{vehicle.license_plate}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Delivery Date</label>
          <input
            type="date"
            className="input"
            value={filters.delivery_date || ''}
            onChange={(e) => handleFilterChange('delivery_date', e.target.value)}
          />
        </div>
      </div>

      <div className="actions">
        <button 
          className="btn btn-primary"
          onClick={() => {
            setEditingDelivery(null)
            setForm({
              customer_name: '',
              delivery_address: '',
              delivery_date: '',
              status: 'pending'
            })
            setShowModal(true)
          }}
        >
          ➕ Add Delivery
        </button>
        <button 
          className="btn btn-secondary"
          onClick={() => loadDeliveries(filters)}
        >
          🔄 Refresh
        </button>
      </div>

      <DataTable
        data={deliveries}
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
                {editingDelivery ? 'Edit Delivery' : 'Add Delivery'}
              </h2>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Customer Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.customer_name}
                    onChange={(e) => setForm(prev => ({ ...prev, customer_name: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Customer Phone</label>
                  <input
                    type="tel"
                    className="form-input"
                    value={form.customer_phone || ''}
                    onChange={(e) => setForm(prev => ({ ...prev, customer_phone: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Delivery Address *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.delivery_address}
                    onChange={(e) => setForm(prev => ({ ...prev, delivery_address: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">City</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.delivery_city || ''}
                    onChange={(e) => setForm(prev => ({ ...prev, delivery_city: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Postal Code</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.delivery_postal_code || ''}
                    onChange={(e) => setForm(prev => ({ ...prev, delivery_postal_code: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Delivery Date *</label>
                  <input
                    type="date"
                    className="form-input"
                    value={form.delivery_date}
                    onChange={(e) => setForm(prev => ({ ...prev, delivery_date: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Time Window Start</label>
                  <input
                    type="time"
                    className="form-input"
                    value={form.time_window_start || ''}
                    onChange={(e) => setForm(prev => ({ ...prev, time_window_start: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Time Window End</label>
                  <input
                    type="time"
                    className="form-input"
                    value={form.time_window_end || ''}
                    onChange={(e) => setForm(prev => ({ ...prev, time_window_end: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Package Count</label>
                  <input
                    type="number"
                    className="form-input"
                    value={form.package_count || ''}
                    onChange={(e) => setForm(prev => ({ ...prev, package_count: Number(e.target.value) || undefined }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Weight (kg)</label>
                  <input
                    type="number"
                    step="0.01"
                    className="form-input"
                    value={form.weight_kg || ''}
                    onChange={(e) => setForm(prev => ({ ...prev, weight_kg: Number(e.target.value) || undefined }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Special Instructions</label>
                  <textarea
                    className="form-textarea"
                    value={form.special_instructions || ''}
                    onChange={(e) => setForm(prev => ({ ...prev, special_instructions: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Driver</label>
                  <select
                    className="form-select"
                    value={form.driver_id || ''}
                    onChange={(e) => setForm(prev => ({ ...prev, driver_id: e.target.value || undefined }))}
                  >
                    <option value="">Select driver</option>
                    {drivers.map(driver => (
                      <option key={driver.id} value={driver.id}>{driver.name}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Vehicle</label>
                  <select
                    className="form-select"
                    value={form.vehicle_id || ''}
                    onChange={(e) => setForm(prev => ({ ...prev, vehicle_id: e.target.value || undefined }))}
                  >
                    <option value="">Select vehicle</option>
                    {vehicles.map(vehicle => (
                      <option key={vehicle.id} value={vehicle.id}>{vehicle.license_plate}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-select"
                    value={form.status || 'pending'}
                    onChange={(e) => setForm(prev => ({ ...prev, status: e.target.value as DeliveryStatus }))}
                  >
                    {DELIVERY_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status.replace('_', ' ')}</option>
                    ))}
                  </select>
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
                  {editingDelivery ? 'Update' : 'Create'}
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

export default DeliveriesPage