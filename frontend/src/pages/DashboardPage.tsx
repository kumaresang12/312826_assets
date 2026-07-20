import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { get_dashboard_stats } from '../api-client'
import type { DashboardStatsResponse } from '../types'

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const navigate = useNavigate()

  useEffect(() => {
    loadStats()
  }, [])

  const loadStats = async () => {
    try {
      setLoading(true)
      const data = await get_dashboard_stats()
      setStats(data)
      setError(null)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleStatClick = (status?: string) => {
    if (status) {
      navigate(`/tickets?status=${status}`)
    } else {
      navigate('/tickets')
    }
  }

  const handleCategoryClick = (category: string) => {
    navigate(`/tickets?category=${category}`)
  }

  if (loading) {
    return (
      <div className="loading">
        Loading dashboard...
      </div>
    )
  }

  if (error) {
    return (
      <div className="card">
        <div className="card-body">
          <p>Error loading dashboard: {error}</p>
          <button className="btn btn-primary" onClick={loadStats}>
            Retry
          </button>
        </div>
      </div>
    )
  }

  if (!stats) return null

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <button className="btn btn-secondary" onClick={loadStats}>
          Refresh
        </button>
      </div>

      <div className="stats-grid">
        <div className="stat-card" onClick={() => handleStatClick()}>
          <div className="stat-value">{stats.total_tickets}</div>
          <div className="stat-label">Total Tickets</div>
        </div>

        <div className="stat-card" onClick={() => handleStatClick('CREATED')}>
          <div className="stat-value">{stats.open_tickets}</div>
          <div className="stat-label">Open Tickets</div>
        </div>

        <div className="stat-card" onClick={() => handleStatClick()}>
          <div className="stat-value">{stats.overdue_tickets}</div>
          <div className="stat-label">Overdue Tickets</div>
        </div>

        <div className="stat-card">
          <div className="stat-value">{stats.avg_resolution_time_hours.toFixed(1)}h</div>
          <div className="stat-label">Avg Resolution Time</div>
        </div>

        <div className="stat-card">
          <div className="stat-value">{(stats.sla_compliance_rate * 100).toFixed(1)}%</div>
          <div className="stat-label">SLA Compliance</div>
        </div>

        <div className="stat-card">
          <div className="stat-value">{(stats.agent_utilization * 100).toFixed(1)}%</div>
          <div className="stat-label">Agent Utilization</div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Tickets by Category</h3>
        </div>
        <div className="card-body">
          <div className="stats-grid">
            {Object.entries(stats.tickets_by_category).map(([category, count]) => (
              <div 
                key={category}
                className="stat-card" 
                onClick={() => handleCategoryClick(category)}
              >
                <div className="stat-value">{count}</div>
                <div className="stat-label">{category}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Tickets by Status</h3>
        </div>
        <div className="card-body">
          <div className="stats-grid">
            {Object.entries(stats.tickets_by_status).map(([status, count]) => (
              <div 
                key={status}
                className="stat-card"
                onClick={() => handleStatClick(status)}
              >
                <div className="stat-value">{count}</div>
                <div className="stat-label">{status.replace('_', ' ')}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}