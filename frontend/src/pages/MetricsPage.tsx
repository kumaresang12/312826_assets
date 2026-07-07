import { useState, useEffect } from 'react'
import { get_dashboard_metrics } from '../api-client'
import type { MetricsResponse, Period } from '../types'
import { PERIOD_OPTIONS } from '../types'

export default function MetricsPage() {
  const [metrics, setMetrics] = useState<MetricsResponse | null>(null)
  const [period, setPeriod] = useState<Period>('30d')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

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

  if (loading) {
    return <div className="loading">Loading metrics...</div>
  }

  if (error) {
    return (
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Metrics</h2>
        </div>
        <p style={{ color: 'var(--error)' }}>{error}</p>
      </div>
    )
  }

  if (!metrics) {
    return <div className="loading">No metrics available</div>
  }

  return (
    <div className="card">
      <div className="card-header">
        <h2 className="card-title">System Metrics</h2>
        <select 
          className="form-select" 
          value={period} 
          onChange={(e) => setPeriod(e.target.value as Period)}
          style={{ width: 'auto' }}
        >
          {PERIOD_OPTIONS.map(p => (
            <option key={p} value={p}>{p}</option>
          ))}
        </select>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Total Users</div>
          <div className="stat-value">{metrics.total_users}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Active Users</div>
          <div className="stat-value">{metrics.active_users}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Reports</div>
          <div className="stat-value">{metrics.total_reports}</div>
        </div>
        <div className="stat-card">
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
    </div>
  )
}