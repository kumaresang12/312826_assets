import { useState, useEffect } from 'react'
import { get_dashboard_metrics } from '../api-client'
import type { DashboardMetricsResponse, Timeframe } from '../types'
import { TIMEFRAME_OPTIONS } from '../types'

export default function DashboardPage() {
  const [metrics, setMetrics] = useState<DashboardMetricsResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [timeframe, setTimeframe] = useState<Timeframe>('30d')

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

  const handleRefresh = () => {
    loadMetrics()
  }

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
        <h1 className="page-title">Dashboard</h1>
        <p className="page-subtitle">Compliance metrics and recent activity</p>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Timeframe</label>
          <select
            className="select"
            value={timeframe}
            onChange={e => setTimeframe(e.target.value as Timeframe)}
          >
            {TIMEFRAME_OPTIONS.map(option => (
              <option key={option} value={option}>{option}</option>
            ))}
          </select>
        </div>
        <button className="btn btn-secondary" onClick={handleRefresh}>
          Refresh
        </button>
      </div>

      <div className="stats-grid">
        <div className="stat-card" onClick={() => window.location.href = '/incidents'}>
          <div className="stat-label">Total Incidents</div>
          <div className="stat-value">{metrics.total_incidents}</div>
        </div>
        
        <div className="stat-card" onClick={() => window.location.href = '/incidents?status=OPEN'}>
          <div className="stat-label">Open Incidents</div>
          <div className="stat-value">{metrics.open_incidents}</div>
        </div>
        
        <div className="stat-card" onClick={() => window.location.href = '/incidents?severity=CRITICAL'}>
          <div className="stat-label">Critical Incidents</div>
          <div className="stat-value">{metrics.critical_incidents}</div>
        </div>
        
        <div className="stat-card" onClick={() => window.location.href = '/compliance-checks'}>
          <div className="stat-label">Compliance Score</div>
          <div className="stat-value">{metrics.compliance_score}%</div>
        </div>
      </div>

      <div className="grid grid-cols-2">
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Framework Scores</h3>
          </div>
          <div className="grid grid-cols-1">
            {Object.entries(metrics.framework_scores).map(([framework, score]) => (
              <div 
                key={framework} 
                className="stat-card"
                onClick={() => window.location.href = `/compliance-checks?framework=${framework}`}
              >
                <div className="stat-label">{framework}</div>
                <div className="stat-value">{score}%</div>
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Recent Incidents</h3>
          </div>
          {metrics.recent_incidents.length === 0 ? (
            <div className="empty-state">
              <p>No recent incidents</p>
            </div>
          ) : (
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>Number</th>
                    <th>Title</th>
                    <th>Severity</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {metrics.recent_incidents.map(incident => (
                    <tr 
                      key={incident.id} 
                      onClick={() => window.location.href = `/incidents/${incident.id}`}
                      style={{ cursor: 'pointer' }}
                    >
                      <td>{incident.incident_number}</td>
                      <td>{incident.title}</td>
                      <td>
                        <span className={`pill pill-${
                          incident.severity === 'LOW' ? 'gray' :
                          incident.severity === 'MEDIUM' ? 'yellow' :
                          incident.severity === 'HIGH' ? 'orange' : 'red'
                        }`}>
                          {incident.severity}
                        </span>
                      </td>
                      <td>
                        <span className={`pill pill-${
                          incident.status === 'OPEN' ? 'blue' :
                          incident.status === 'INVESTIGATING' ? 'yellow' :
                          incident.status === 'RESOLVED' ? 'green' : 'gray'
                        }`}>
                          {incident.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {metrics.top_violations.length > 0 && (
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Top Violations</h3>
          </div>
          <ul>
            {metrics.top_violations.map((violation, index) => (
              <li key={index} style={{ padding: '0.5rem 0' }}>{violation}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}