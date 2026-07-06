import React, { useState, useEffect } from 'react'
import { 
  get_tracking_data,
  get_drivers,
  get_vehicles,
  get_deliveries
} from '../api-client'
import type { 
  TrackingResponse,
  TrackingListParams,
  DriverResponse,
  VehicleResponse,
  DeliveryResponse
} from '../types'

function TrackingPage() {
  const [trackingData, setTrackingData] = useState<TrackingResponse[]>([])
  const [drivers, setDrivers] = useState<DriverResponse[]>([])
  const [vehicles, setVehicles] = useState<VehicleResponse[]>([])
  const [deliveries, setDeliveries] = useState<DeliveryResponse[]>([])
  const [loading, setLoading] = useState(false)
  const [filters, setFilters] = useState<TrackingListParams>({})
  const [selectedTracking, setSelectedTracking] = useState<TrackingResponse | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  const loadTrackingData = async (params: TrackingListParams = {}) => {
    setLoading(true)
    try {
      const response = await get_tracking_data(params)
      setTrackingData(response.items)
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadDropdownData = async () => {
    try {
      const [driversRes, vehiclesRes, deliveriesRes] = await Promise.all([
        get_drivers({ page_size: 100 }),
        get_vehicles({ page_size: 100 }),
        get_deliveries({ page_size: 100 })
      ])
      setDrivers(driversRes.items)
      setVehicles(vehiclesRes.items)
      setDeliveries(deliveriesRes.items)
    } catch (error) {
      console.error('Failed to load dropdown data:', error)
    }
  }

  useEffect(() => {
    loadTrackingData(filters)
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

  const handleFilterChange = (key: keyof TrackingListParams, value: string) => {
    setFilters(prev => ({
      ...prev,
      [key]: value || undefined
    }))
  }

  const getVehicleInfo = (vehicleId: string) => {
    const vehicle = vehicles.find(v => v.id === vehicleId)
    return vehicle ? `${vehicle.license_plate} (${vehicle.vehicle_type})` : 'Unknown Vehicle'
  }

  const getDriverName = (driverId: string | undefined) => {
    if (!driverId) return 'No Driver'
    const driver = drivers.find(d => d.id === driverId)
    return driver ? driver.name : 'Unknown Driver'
  }

  const getDeliveryInfo = (deliveryId: string | undefined) => {
    if (!deliveryId) return 'No Delivery'
    const delivery = deliveries.find(d => d.id === deliveryId)
    return delivery ? `${delivery.delivery_number} - ${delivery.customer_name}` : 'Unknown Delivery'
  }

  const formatTimestamp = (timestamp: string) => {
    return new Date(timestamp).toLocaleString()
  }

  const formatSpeed = (speed: number | undefined) => {
    return speed ? `${speed} km/h` : 'N/A'
  }

  const formatCoordinates = (lat: number, lng: number) => {
    return `${lat.toFixed(6)}, ${lng.toFixed(6)}`
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Real-Time Tracking</h1>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Vehicle</label>
          <select
            className="select"
            value={filters.vehicle_id || ''}
            onChange={(e) => handleFilterChange('vehicle_id', e.target.value)}
          >
            <option value="">All Vehicles</option>
            {vehicles.map(vehicle => (
              <option key={vehicle.id} value={vehicle.id}>
                {vehicle.license_plate} ({vehicle.vehicle_type})
              </option>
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
          <label className="filter-label">Delivery</label>
          <select
            className="select"
            value={filters.delivery_id || ''}
            onChange={(e) => handleFilterChange('delivery_id', e.target.value)}
          >
            <option value="">All Deliveries</option>
            {deliveries.map(delivery => (
              <option key={delivery.id} value={delivery.id}>
                {delivery.delivery_number} - {delivery.customer_name}
              </option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">From Time</label>
          <input
            type="datetime-local"
            className="input"
            value={filters.from_time || ''}
            onChange={(e) => handleFilterChange('from_time', e.target.value)}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">To Time</label>
          <input
            type="datetime-local"
            className="input"
            value={filters.to_time || ''}
            onChange={(e) => handleFilterChange('to_time', e.target.value)}
          />
        </div>
      </div>

      <div className="actions">
        <button 
          className="btn btn-secondary"
          onClick={() => loadTrackingData(filters)}
        >
          🔄 Refresh
        </button>
      </div>

      <div className="tracking-container">
        <div className="map-container">
          <div className="map-placeholder">
            🗺️ Map View
            <br />
            <small>Real-time vehicle tracking would be displayed here</small>
            {selectedTracking && (
              <div style={{ 
                position: 'absolute', 
                top: '1rem', 
                left: '1rem', 
                background: 'white', 
                padding: '1rem', 
                borderRadius: '0.5rem',
                boxShadow: 'var(--shadow)',
                maxWidth: '300px'
              }}>
                <h4>Selected Location</h4>
                <p><strong>Vehicle:</strong> {getVehicleInfo(selectedTracking.vehicle_id)}</p>
                <p><strong>Driver:</strong> {getDriverName(selectedTracking.driver_id)}</p>
                <p><strong>Coordinates:</strong> {formatCoordinates(selectedTracking.latitude, selectedTracking.longitude)}</p>
                <p><strong>Speed:</strong> {formatSpeed(selectedTracking.speed_kmh)}</p>
                <p><strong>Time:</strong> {formatTimestamp(selectedTracking.timestamp)}</p>
              </div>
            )}
          </div>
        </div>

        <div className="tracking-sidebar">
          <h3>Live Tracking Data</h3>
          {loading && <div className="loading">Loading tracking data...</div>}
          
          {!loading && trackingData.length === 0 && (
            <div className="empty-state">
              <div className="empty-state-icon">📍</div>
              <p>No tracking data found</p>
            </div>
          )}

          {trackingData.map(tracking => (
            <div 
              key={tracking.id} 
              className={`tracking-item ${selectedTracking?.id === tracking.id ? 'selected' : ''}`}
              onClick={() => setSelectedTracking(tracking)}
            >
              <div className="vehicle-info">
                {getVehicleInfo(tracking.vehicle_id)}
              </div>
              <div className="location-info">
                📍 {formatCoordinates(tracking.latitude, tracking.longitude)}
              </div>
              {tracking.speed_kmh && (
                <div className="location-info">
                  🚗 {formatSpeed(tracking.speed_kmh)}
                </div>
              )}
              <div className="location-info">
                👨‍💼 {getDriverName(tracking.driver_id)}
              </div>
              {tracking.delivery_id && (
                <div className="location-info">
                  📦 {getDeliveryInfo(tracking.delivery_id)}
                </div>
              )}
              <div className="timestamp">
                {formatTimestamp(tracking.timestamp)}
              </div>
            </div>
          ))}
        </div>
      </div>

      {toast && (
        <div className={`toast ${toast.includes('success') ? 'success' : 'error'}`}>
          {toast}
        </div>
      )}
    </div>
  )
}

export default TrackingPage