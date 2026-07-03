import { useState, useEffect } from 'react'
import { get_dashboard_metrics } from '../api-client'
import type { DashboardMetricsResponse } from '../types'

export default function MetricsPage() {
  const [metrics, setMetrics] = useState<DashboardMetricsResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [timeframe, setTimeframe] = useState('30d')

  const loadMetrics = async () => {
    try {
      setLoading(true)
      const data = await get_dashboard_metrics({ timeframe })
      setMetrics(data)
      setError(null)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadMetrics()
  }, [timeframe])

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
      </div>
    )
  }

  if (error) {
    return <div className="error">{error}</div>
  }

  if (!metrics) return null

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Metrics Overview</h1>
        <p className="page-subtitle">Detailed compliance and security metrics</p>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Timeframe</label>
          <select
            className="select"
            value={timeframe}
            onChange={e => setTimeframe(e.target.value)}
          >
            <option value="24h">Last 24 hours</option>
            <option value="7d">Last 7 days</option>
            <option value="30d">Last 30 days</option>
            <option value="90d">Last 90 days</option>
          </select>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Total Incidents</div>
          <div className="stat-value">{metrics.total_incidents}</div>
        </div>
        
        <div className="stat-card">
          <div className="stat-label">Open Incidents</div>
          <div className="stat-value">{metrics.open_incidents}</div>
        </div>
        
        <div className="stat-card">
          <div className="stat-label">Critical Incidents</div>
          <div className="stat-value">{metrics.critical_incidents}</div>
        </div>
        
        <div className="stat-card">
          <div className="stat-label">Overall Compliance Score</div>
          <div className="stat-value">{metrics.compliance_score}%</div>
        </div>
      </div>

      <div className="grid grid-cols-1">
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Framework Compliance Scores</h3>
          </div>
          <div className="grid grid-cols-3">
            {Object.entries(metrics.framework_scores).map(([framework, score]) => (
              <div key={framework} className="stat-card">
                <div className="stat-label">{framework}</div>
                <div className="stat-value">{score}%</div>
                <div className={`stat-change ${Number(score) >= 80 ? 'positive' : 'negative'}`}>
                  {Number(score) >= 80 ? 'Compliant' : 'Needs Attention'}
                </div>
              </div>
            ))}
          </div>
        </div>

        {metrics.top_violations.length > 0 && (
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Top Compliance Violations</h3>
            </div>
            <ul>
              {metrics.top_violations.map((violation, index) => (
                <li key={index} style={{ 
                  padding: '0.75rem 0', 
                  borderBottom: index < metrics.top_violations.length - 1 ? '1px solid var(--border)' : 'none'
                }}>
                  <strong>{index + 1}.</strong> {violation}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  )
}