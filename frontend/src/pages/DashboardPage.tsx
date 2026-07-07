import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { get_dashboard_metrics } from '../api-client'
import type { MetricsResponse, Period } from '../types'
import { PERIOD_OPTIONS } from '../types'

export default function DashboardPage() {
  const [metrics, setMetrics] = useState<MetricsResponse | null>(null)
  const [period, setPeriod] = useState<Period>('30d')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const navigate = useNavigate()

  useEffect(() => {
    loadMetrics()
  }, [period])

  const loadMetrics = async () => {
    try {
      setLoading(true)
      setError(null)
      const data = await get_dashboard_metrics({ period })
      setMetrics(data)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handlePeriodChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setPeriod(e.target.value as Period)
  }

  const handleRefresh = () => {
    loadMetrics()
  }

  if (loading) {
    return <div className="loading">Loading dashboard metrics...</div>
  }

  if (error) {
    return (
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Dashboard</h2>
          <button className="btn btn-primary" onClick={handleRefresh}>
            Retry
          </button>
        </div>
        <p style={{ color: 'var(--error)' }}>{error}</p>
      </div>
    )
  }

  if (!metrics) {
    return <div className="loading">No metrics available</div>
  }

  return (
    <>
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Dashboard Overview</h2>
          <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
            <select 
              className="form-select" 
              value={period} 
              onChange={handlePeriodChange}
              style={{ width: 'auto' }}
            >
              {PERIOD_OPTIONS.map(p => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
            <button className="btn btn-secondary" onClick={handleRefresh}>
              Refresh
            </button>
          </div>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/users')}>
          <div className="stat-label">Total Users</div>
          <div className="stat-value">{metrics.total_users}</div>
        </div>

        <div className="stat-card" onClick={() => navigate('/users?status=active')}>
          <div className="stat-label">Active Users</div>
          <div className="stat-value">{metrics.active_users}</div>
        </div>

        <div className="stat-card" onClick={() => navigate('/reports')}>
          <div className="stat-label">Total Reports</div>
          <div className="stat-value">{metrics.total_reports}</div>
        </div>

        <div className="stat-card" onClick={() => navigate('/settings?category=system')}>
          <div className="stat-label">System Uptime</div>
          <div className="stat-value">{metrics.system_uptime.toFixed(1)}%</div>
        </div>

        {metrics.storage_used_gb !== undefined && (
          <div className="stat-card">
            <div className="stat-label">Storage Used</div>
            <div className="stat-value">{metrics.storage_used_gb.toFixed(1)} GB</div>
          </div>
        )}
      </div>
    </>
  )
}