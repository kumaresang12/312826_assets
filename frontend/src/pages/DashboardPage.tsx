import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { get_dashboard_stats } from '../api-client'
import type { DashboardStats } from '../types'

const DashboardPage = () => {
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const navigate = useNavigate()

  const loadStats = async () => {
    try {
      setLoading(true)
      setError(null)
      const data = await get_dashboard_stats()
      setStats(data)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadStats()
  }, [])

  const handleRefresh = () => {
    loadStats()
  }

  if (loading) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Dashboard</h1>
        </div>
        <div className="loading">Loading dashboard stats...</div>
      </div>
    )
  }

  if (error) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Dashboard</h1>
        </div>
        <div className="error">Error loading dashboard: {error}</div>
      </div>
    )
  }

  if (!stats) return null

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <button onClick={handleRefresh} className="btn btn-secondary">
          Refresh
        </button>
      </div>

      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/tickets')}>
          <div className="stat-value">{stats.total_tickets}</div>
          <div className="stat-label">Total Tickets</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/tickets?status=open')}>
          <div className="stat-value">{stats.open_tickets}</div>
          <div className="stat-label">Open Tickets</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/tickets')}>
          <div className="stat-value">{stats.overdue_tickets}</div>
          <div className="stat-label">Overdue Tickets</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/sla-monitor')}>
          <div className="stat-value">{stats.sla_compliance.toFixed(1)}%</div>
          <div className="stat-label">SLA Compliance</div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
        <div className="card">
          <div className="card-header">
            <h3>Tickets by Priority</h3>
          </div>
          <div className="card-content">
            {Object.entries(stats.tickets_by_priority).map(([priority, count]) => (
              <div key={priority} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                <span className={`badge badge-priority-${priority}`}>{priority}</span>
                <span>{count}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3>Tickets by Status</h3>
          </div>
          <div className="card-content">
            {Object.entries(stats.tickets_by_status).map(([status, count]) => (
              <div key={status} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                <span className={`badge badge-status-${status}`}>{status.replace('_', ' ')}</span>
                <span>{count}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {stats.agent_performance && stats.agent_performance.length > 0 && (
        <div className="card" style={{ marginTop: '1.5rem' }}>
          <div className="card-header">
            <h3>Agent Performance</h3>
          </div>
          <div className="card-content">
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>Agent</th>
                    <th>Tickets Resolved</th>
                    <th>Avg Resolution Time</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.agent_performance.map((agent, index) => (
                    <tr key={index}>
                      <td>{agent.agent_name}</td>
                      <td>{agent.tickets_resolved}</td>
                      <td>{agent.avg_resolution_time.toFixed(1)} hours</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default DashboardPage