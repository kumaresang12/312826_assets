import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { get_routes, get_vehicles, get_drivers, get_bookings } from '../api-client'
import type { RouteResponse, VehicleResponse, DriverResponse, BookingResponse } from '../types'

export default function DashboardPage() {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [stats, setStats] = useState({
    totalRoutes: 0,
    activeVehicles: 0,
    availableDrivers: 0,
    recentBookings: 0
  })

  useEffect(() => {
    const loadStats = async () => {
      try {
        setLoading(true)
        const [routesRes, vehiclesRes, driversRes, bookingsRes] = await Promise.all([
          get_routes(),
          get_vehicles({ status: 'active' }),
          get_drivers({ status: 'active' }),
          get_bookings()
        ])
        
        setStats({
          totalRoutes: routesRes.total,
          activeVehicles: vehiclesRes.total,
          availableDrivers: driversRes.total,
          recentBookings: bookingsRes.total
        })
      } catch (err) {
        setError((err as Error).message)
      } finally {
        setLoading(false)
      }
    }

    loadStats()
  }, [])

  const handleRefresh = async () => {
    const loadStats = async () => {
      try {
        const [routesRes, vehiclesRes, driversRes, bookingsRes] = await Promise.all([
          get_routes(),
          get_vehicles({ status: 'active' }),
          get_drivers({ status: 'active' }),
          get_bookings()
        ])
        
        setStats({
          totalRoutes: routesRes.total,
          activeVehicles: vehiclesRes.total,
          availableDrivers: driversRes.total,
          recentBookings: bookingsRes.total
        })
      } catch (err) {
        setError((err as Error).message)
      }
    }

    await loadStats()
  }

  if (loading) {
    return <div className="loading">Loading dashboard...</div>
  }

  if (error) {
    return <div className="error">Error loading dashboard: {error}</div>
  }

  return (
    <div>
      <div className="card-header">
        <h3 className="card-title">Dashboard Overview</h3>
        <button className="btn btn-secondary" onClick={handleRefresh}>
          Refresh
        </button>
      </div>
      
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/routes')}>
          <p className="stat-label">Total Routes</p>
          <p className="stat-value">{stats.totalRoutes}</p>
        </div>
        
        <div className="stat-card" onClick={() => navigate('/vehicles?status=active')}>
          <p className="stat-label">Active Vehicles</p>
          <p className="stat-value">{stats.activeVehicles}</p>
        </div>
        
        <div className="stat-card" onClick={() => navigate('/drivers?status=active')}>
          <p className="stat-label">Available Drivers</p>
          <p className="stat-value">{stats.availableDrivers}</p>
        </div>
        
        <div className="stat-card" onClick={() => navigate('/bookings')}>
          <p className="stat-label">Recent Bookings</p>
          <p className="stat-value">{stats.recentBookings}</p>
        </div>
      </div>
    </div>
  )
}