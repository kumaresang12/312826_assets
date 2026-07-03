import { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { get_deliveries, create_delivery, update_delivery, update_delivery_status, get_orders } from '../api-client'
import type { DeliveryResponse, DeliveryCreate, DeliveryUpdate, DeliveryListParams, OrderResponse } from '../types'

function DeliveriesPage() {
  const [deliveries, setDeliveries] = useState<DeliveryResponse[]>([])
  const [orders, setOrders] = useState<OrderResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editingDelivery, setEditingDelivery] = useState<DeliveryResponse | null>(null)
  const [filtersOpen, setFiltersOpen] = useState(true)
  const [updating, setUpdating] = useState<string | null>(null)
  
  const [filters, setFilters] = useState<DeliveryListParams>({
    page: 1,
    page_size: 20,
    sort_by: 'scheduled_time',
    order: 'asc'
  })
  
  const [createForm, setCreateForm] = useState<DeliveryCreate>({
    order_id: '',
    driver_id: '',
    vehicle_type: 'premium_van',
    scheduled_time: '',
    pickup_location: '',
    delivery_location: '',
    special_handling: ''
  })
  
  const [editForm, setEditForm] = useState<DeliveryUpdate>({})

  const loadDeliveries = async () => {
    try {
      setLoading(true)
      const response = await get_deliveries(filters)
      setDeliveries(response.items)
      setError(null)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadOrders = async () => {
    try {
      const response = await get_orders({ status: 'ready' })
      setOrders(response.items)
    } catch (err) {
      console.error('Failed to load orders:', err)
    }
  }

  useEffect(() => {
    loadDeliveries()
  }, [filters])

  useEffect(() => {
    loadOrders()
  }, [])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await create_delivery(createForm)
      setShowCreateModal(false)
      setCreateForm({
        order_id: '',
        driver_id: '',
        vehicle_type: 'premium_van',
        scheduled_time: '',
        pickup_location: '',
        delivery_location: '',
        special_handling: ''
      })
      setToast('Delivery created successfully')
      loadDeliveries()
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingDelivery) return
    
    try {
      await update_delivery(editingDelivery.id, editForm)
      setShowEditModal(false)
      setEditingDelivery(null)
      setEditForm({})
      setToast('Delivery updated successfully')
      loadDeliveries()
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleStatusUpdate = async (id: string, status: string) => {
    setUpdating(id)
    try {
      await update_delivery_status(id, { status })
      setToast('Status updated successfully')
      loadDeliveries()
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setUpdating(null)
    }
  }

  const openEditModal = (delivery: DeliveryResponse) => {
    setEditingDelivery(delivery)
    setEditForm({
      driver_id: delivery.driver_id,
      vehicle_type: delivery.vehicle_type,
      scheduled_time: delivery.scheduled_time,
      pickup_location: delivery.pickup_location || '',
      delivery_location: delivery.delivery_location || '',
      special_handling: delivery.special_handling || '',
      status: delivery.status
    })
    setShowEditModal(true)
  }

  const formatDateTime = (dateString: string) => {
    return new Date(dateString).toLocaleString()
  }

  const getVehicleIcon = (type: string) => {
    const icons: Record<string, string> = {
      premium_van: '🚐',
      thermal_bike: '🏍️',
      setup_truck: '🚚',
      refrigerated_unit: '❄️'
    }
    return icons[type] || '🚛'
  }

  const renderTemperature = (temp?: number) => {
    if (!temp) return '-'
    
    const isNormal = (temp >= 4 && temp <= 8) || (temp >= 65 && temp <= 75)
    return (
      <div className={`temperature-display ${isNormal ? 'temp-normal' : 'temp-alert'}`}>
        {temp}°C
        {!isNormal && ' ⚠️'}
      </div>
    )
  }

  const renderLocation = (location: string | number | { latitude: number; longitude: number; } | undefined): React.ReactNode => {
    if (!location) return '-'
    if (typeof location === 'object' && 'latitude' in location) {
      return `${location.latitude}, ${location.longitude}`
    }
    return String(location)
  }

  const columns: Column<DeliveryResponse>[] = [
    { 
      key: 'delivery_number', 
      header: 'Delivery #',
      render: (value) => <span className="link">{value}</span>
    },
    { 
      key: 'order_number', 
      header: 'Order #',
      render: (value) => <span className="link">{value}</span>
    },
    { key: 'driver_name', header: 'Driver' },
    {
      key: 'vehicle_type',
      header: 'Vehicle',
      render: (value) => (
        <div className="vehicle-icon">
          {getVehicleIcon(String(value))} {String(value).replace('_', ' ').toUpperCase()}
        </div>
      )
    },
    { 
      key: 'scheduled_time', 
      header: 'Scheduled',
      render: (value) => formatDateTime(String(value))
    },
    {
      key: 'pickup_location',
      header: 'Pickup',
      render: (value, _row) => renderLocation(value)
    },
    {
      key: 'delivery_location',
      header: 'Delivery',
      render: (value, _row) => renderLocation(value)
    },
    {
      key: 'status',
      header: 'Status',
      render: (value, row) => (
        <div className="dropdown">
          <div className={`status-pill status-${value}`}>
            {updating === row.id ? 'Updating...' : String(value).replace('_', ' ').toUpperCase()}
          </div>
          <div className="dropdown-content">
            {['assigned', 'picked_up', 'in_transit', 'delivered', 'failed'].map(status => (
              <button
                key={status}
                className="dropdown-item"
                onClick={() => handleStatusUpdate(row.id, status)}
                disabled={updating === row.id}
              >
                {status.replace('_', ' ').toUpperCase()}
              </button>
            ))}
          </div>
        </div>
      )
    },
    { 
      key: 'current_temperature', 
      header: 'Temp',
      render: (value) => renderTemperature(Number(value))
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="icon-btn" onClick={() => openEditModal(row)}>
            ✏️
          </button>
          <button className="icon-btn" title="View Location">
            📍
          </button>
        </div>
      )
    }
  ]

  if (loading && deliveries.length === 0) {
    return (
      <div className="loading-spinner">
        <div className="spinner"></div>
      </div>
    )
  }

  return (
    <>
      <div className="filters-section card">
        <div className="filters-header" onClick={() => setFiltersOpen(!filtersOpen)}>
          <h3>Filters</h3>
          <span>{filtersOpen ? '−' : '+'}</span>
        </div>
        {filtersOpen && (
          <div className="filters-content">
            <div className="form-group">
              <label className="form-label">Status</label>
              <select 
                className="form-select"
                value={filters.status || ''}
                onChange={(e) => setFilters({ ...filters, status: e.target.value as any, page: 1 })}
              >
                <option value="">All</option>
                {['assigned', 'picked_up', 'in_transit', 'delivered', 'failed'].map(status => (
                  <option key={status} value={status}>{status.replace('_', ' ').toUpperCase()}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Vehicle Type</label>
              <select 
                className="form-select"
                value={filters.vehicle_type || ''}
                onChange={(e) => setFilters({ ...filters, vehicle_type: e.target.value as any, page: 1 })}
              >
                <option value="">All</option>
                {['premium_van', 'thermal_bike', 'setup_truck', 'refrigerated_unit'].map(type => (
                  <option key={type} value={type}>{type.replace('_', ' ').toUpperCase()}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Date From</label>
              <input 
                type="date"
                className="form-input"
                value={filters.date_from || ''}
                onChange={(e) => setFilters({ ...filters, date_from: e.target.value, page: 1 })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Date To</label>
              <input 
                type="date"
                className="form-input"
                value={filters.date_to || ''}
                onChange={(e) => setFilters({ ...filters, date_to: e.target.value, page: 1 })}
              />
            </div>
          </div>
        )}
      </div>

      <div className="actions-bar">
        <div className="actions-left">
          <h2>Deliveries</h2>
        </div>
        <div className="actions-right">
          <button className="btn btn-secondary" onClick={loadDeliveries}>
            🔄 Refresh
          </button>
          <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
            + Schedule Delivery
          </button>
        </div>
      </div>

      {error && (
        <div className="card" style={{ background: 'var(--color-red)', color: 'white', marginBottom: '1rem' }}>
          <div className="card-content">Error: {error}</div>
        </div>
      )}

      <DataTable data={deliveries} columns={columns} />

      {showCreateModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Schedule New Delivery</h3>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="modal-content">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Order *</label>
                    <select 
                      className="form-select"
                      value={createForm.order_id}
                      onChange={(e) => setCreateForm({ ...createForm, order_id: e.target.value })}
                      required
                    >
                      <option value="">Select Order</option>
                      {orders.map(order => (
                        <option key={order.id} value={order.id}>
                          {order.order_number} - {order.customer_name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Driver ID *</label>
                    <input 
                      type="text"
                      className="form-input"
                      value={createForm.driver_id}
                      onChange={(e) => setCreateForm({ ...createForm, driver_id: e.target.value })}
                      placeholder="Enter driver UUID"
                      required
                    />
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Vehicle Type *</label>
                      <select 
                        className="form-select"
                        value={createForm.vehicle_type}
                        onChange={(e) => setCreateForm({ ...createForm, vehicle_type: e.target.value as any })}
                        required
                      >
                        {['premium_van', 'thermal_bike', 'setup_truck', 'refrigerated_unit'].map(type => (
                          <option key={type} value={type}>
                            {getVehicleIcon(type)} {type.replace('_', ' ').toUpperCase()}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Scheduled Time *</label>
                      <input 
                        type="datetime-local"
                        className="form-input"
                        value={createForm.scheduled_time}
                        onChange={(e) => setCreateForm({ ...createForm, scheduled_time: e.target.value })}
                        required
                      />
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Pickup Location</label>
                    <input 
                      type="text"
                      className="form-input"
                      value={createForm.pickup_location}
                      onChange={(e) => setCreateForm({ ...createForm, pickup_location: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Delivery Location</label>
                    <input 
                      type="text"
                      className="form-input"
                      value={createForm.delivery_location}
                      onChange={(e) => setCreateForm({ ...createForm, delivery_location: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Special Handling</label>
                    <textarea 
                      className="form-textarea"
                      value={createForm.special_handling}
                      onChange={(e) => setCreateForm({ ...createForm, special_handling: e.target.value })}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Schedule Delivery
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && editingDelivery && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Edit Delivery</h3>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-content">
                <div className="form-grid">
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Driver ID</label>
                      <input 
                        type="text"
                        className="form-input"
                        value={editForm.driver_id || ''}
                        onChange={(e) => setEditForm({ ...editForm, driver_id: e.target.value })}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Vehicle Type</label>
                      <select 
                        className="form-select"
                        value={editForm.vehicle_type || ''}
                        onChange={(e) => setEditForm({ ...editForm, vehicle_type: e.target.value as any })}
                      >
                        {['premium_van', 'thermal_bike', 'setup_truck', 'refrigerated_unit'].map(type => (
                          <option key={type} value={type}>
                            {getVehicleIcon(type)} {type.replace('_', ' ').toUpperCase()}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Scheduled Time</label>
                    <input 
                      type="datetime-local"
                      className="form-input"
                      value={editForm.scheduled_time || ''}
                      onChange={(e) => setEditForm({ ...editForm, scheduled_time: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select 
                      className="form-select"
                      value={editForm.status || ''}
                      onChange={(e) => setEditForm({ ...editForm, status: e.target.value as any })}
                    >
                      {['assigned', 'picked_up', 'in_transit', 'delivered', 'failed'].map(status => (
                        <option key={status} value={status}>{status.replace('_', ' ').toUpperCase()}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update Delivery
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('Error') || toast.includes('Failed') ? 'error' : 'success'}`}>
          {toast}
        </div>
      )}
    </>
  )
}

export default DeliveriesPage