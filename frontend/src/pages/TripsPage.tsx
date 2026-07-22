import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import DataTable from '../components/DataTable'
import { get_trips, get_routes, get_vehicles, get_drivers } from '../api-client'
import type { TripResponse, TripListParams, RouteResponse, VehicleResponse, DriverResponse } from '../types'
import { TRIP_STATUS_OPTIONS } from '../types'

export default function TripsPage() {
  const navigate = useNavigate()
  const [trips, setTrips] = useState<TripResponse[]>([])
  const [routes, setRoutes] = useState<RouteResponse[]>([])
  const [vehicles, setVehicles] = useState<VehicleResponse[]>([])
  const [drivers, setDrivers] = useState<DriverResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filters, setFilters] = useState<TripListParams>({})
  const [autoRefresh, setAutoRefresh] = useState(false)
  const [refreshInterval, setRefreshInterval] = useState<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true)
        const [tripsData, routesData, vehiclesData, driversData] = await Promise.all([
          get_trips(filters),
          get_routes(),
          get_vehicles(),
          get_drivers()
        ])
        setTrips(tripsData.data)
        setRoutes(routesData.data)
        setVehicles(vehiclesData.data)
        setDrivers(driversData.data)
      } catch (err) {
        setError((err as Error).message)
      } finally {
        setLoading(false)
      }
    }

    loadData()
  }, [filters])

  useEffect(() => {
    if (autoRefresh) {
      const interval = setInterval(async () => {
        try {
          const data = await get_trips(filters)
          setTrips(data.data)
        } catch (err) {
          console.error('Auto-refresh failed:', err)
        }
      }, 30000)
      setRefreshInterval(interval)
    } else {
      if (refreshInterval) {
        clearInterval(refreshInterval)
        setRefreshInterval(null)
      }
    }

    return () => {
      if (refreshInterval) {
        clearInterval(refreshInterval)
      }
    }
  }, [autoRefresh, filters])

  const columns = [
    { key: 'trip_number' as keyof TripResponse, header: 'Trip Number' },
    { key: 'route_name' as keyof TripResponse, header: 'Route' },
    { key: 'vehicle_license_plate' as keyof TripResponse, header: 'Vehicle' },
    { key: 'driver_name' as keyof TripResponse, header: 'Driver' },
    {
      key: 'scheduled_departure' as keyof TripResponse,
      header: 'Scheduled Departure',
      render: (value: any) => new Date(value).toLocaleString()
    },
    { key: 'passenger_count' as keyof TripResponse, header: 'Passengers' },
    {
      key: 'status' as keyof TripResponse,
      header: 'Status',
      render: (value: any) => (
        <span className={`pill pill-${value}`}>{value}</span>
      )
    },
    {
      key: 'current_latitude' as keyof TripResponse,
      header: 'Location',
      render: (_value: any, row: TripResponse) => 
        row.current_latitude && row.current_longitude ? 
          <span className="gps-icon">📍</span> : ''
    },
    {
      key: 'id' as keyof TripResponse,
      header: 'Actions',
      render: (_value: any, row: TripResponse) => (
        <div className="table-actions">
          <button className="btn btn-secondary btn-icon" onClick={() => navigate(`/trips/${row.id}`)}>
            👁
          </button>
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Trips</h3>
          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
            <label className="checkbox-label">
              <input
                type="checkbox"
                className="checkbox"
                checked={autoRefresh}
                onChange={e => setAutoRefresh(e.target.checked)}
              />
              Auto-refresh (30s)
            </label>
          </div>
        </div>
        
        <div className="card-content">
          <div className="filters">
            <div className="filter-group">
              <label className="filter-label">Status</label>
              <select
                className="select"
                value={filters.status || ''}
                onChange={e => setFilters({ ...filters, status: e.target.value as any || undefined })}
              >
                <option value="">All statuses</option>
                {TRIP_STATUS_OPTIONS.map(status => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </select>
            </div>
            <div className="filter-group">
              <label className="filter-label">Route</label>
              <select
                className="select"
                value={filters.route_id || ''}
                onChange={e => setFilters({ ...filters, route_id: e.target.value || undefined })}
              >
                <option value="">All routes</option>
                {routes.map(route => (
                  <option key={route.id} value={route.id}>{route.name}</option>
                ))}
              </select>
            </div>
            <div className="filter-group">
              <label className="filter-label">Vehicle</label>
              <select
                className="select"
                value={filters.vehicle_id || ''}
                onChange={e => setFilters({ ...filters, vehicle_id: e.target.value || undefined })}
              >
                <option value="">All vehicles</option>
                {vehicles.map(vehicle => (
                  <option key={vehicle.id} value={vehicle.id}>{vehicle.license_plate}</option>
                ))}
              </select>
            </div>
            <div className="filter-group">
              <label className="filter-label">Driver</label>
              <select
                className="select"
                value={filters.driver_id || ''}
                onChange={e => setFilters({ ...filters, driver_id: e.target.value || undefined })}
              >
                <option value="">All drivers</option>
                {drivers.map(driver => (
                  <option key={driver.id} value={driver.id}>{driver.first_name} {driver.last_name}</option>
                ))}
              </select>
            </div>
            <div className="filter-group">
              <label className="filter-label">Date</label>
              <input
                type="date"
                className="input"
                value={filters.date || ''}
                onChange={e => setFilters({ ...filters, date: e.target.value || undefined })}
              />
            </div>
          </div>

          {error && <div className="error">{error}</div>}
          
          <DataTable
            data={trips}
            columns={columns}
            loading={loading}
            emptyMessage="No trips found"
          />
        </div>
      </div>
    </div>
  )
}