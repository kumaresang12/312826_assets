import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { get_dashboard_stats } from '../api-client'
import type { DashboardStats, DashboardPeriod } from '../types'
import { DASHBOARD_PERIOD_OPTIONS } from '../types'

function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [period, setPeriod] = useState<DashboardPeriod>('today')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const navigate = useNavigate()

  const loadStats = async (selectedPeriod: string = period) => {
    try {
      setLoading(true)
      setError(null)
      const data = await get_dashboard_stats(selectedPeriod)
      setStats(data)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadStats()
  }, [period])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleRefresh = () => {
    loadStats()
    setToast('Dashboard refreshed')
  }

  const handleStatClick = (type: string) => {
    switch (type) {
      case 'bookings':
        navigate('/bookings')
        break
      case 'drivers':
        navigate('/drivers?status=active')
        break
      case 'revenue':
        navigate('/bookings?status=completed')
        break
    }
  }

  if (loading) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">Transport management overview</p>
        </div>
        <div className="loading">Loading dashboard...</div>
      </div>
    )
  }

  if (error) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">Transport management overview</p>
        </div>
        <div className="error">Error: {error}</div>
      </div>
    )
  }

  return (
    <div>
      {toast && (
        <div className="toast toast-success">
          {toast}
        </div>
      )}
      
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <p className="page-subtitle">Transport management overview</p>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Period</label>
          <select 
            className="select" 
            value={period}
            onChange={(e) => setPeriod(e.target.value as DashboardPeriod)}
          >
            {DASHBOARD_PERIOD_OPTIONS.map(option => (
              <option key={option} value={option}>
                {option.charAt(0).toUpperCase() + option.slice(1)}
              </option>
            ))}
          </select>
        </div>
        <button className="btn btn-secondary" onClick={handleRefresh}>
          🔄 Refresh
        </button>
      </div>

      {stats && (
        <div className="stats-grid">
          <div className="stat-card" onClick={() => handleStatClick('bookings')}>
            <div className="stat-label">Total Bookings</div>
            <div className="stat-value">{stats.total_bookings.toLocaleString()}</div>
          </div>
          
          <div className="stat-card" onClick={() => handleStatClick('drivers')}>
            <div className="stat-label">Active Drivers</div>
            <div className="stat-value">{stats.active_drivers.toLocaleString()}</div>
          </div>
          
          <div className="stat-card" onClick={() => handleStatClick('revenue')}>
            <div className="stat-label">Revenue</div>
            <div className="stat-value">${stats.revenue.toLocaleString()}</div>
          </div>
          
          <div className="stat-card">
            <div className="stat-label">Completed Trips</div>
            <div className="stat-value">{stats.completed_trips.toLocaleString()}</div>
          </div>
          
          <div className="stat-card">
            <div className="stat-label">Avg Trip Time</div>
            <div className="stat-value">{stats.avg_trip_time.toFixed(1)}m</div>
          </div>
          
          <div className="stat-card">
            <div className="stat-label">Customer Satisfaction</div>
            <div className="stat-value">{(stats.customer_satisfaction * 100).toFixed(1)}%</div>
          </div>
        </div>
      )}
    </div>
  )
}

export default DashboardPage