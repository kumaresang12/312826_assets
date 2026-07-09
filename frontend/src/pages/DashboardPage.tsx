import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { get_dashboard_stats } from '../api-client'
import type { DashboardStats } from '../types'

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const navigate = useNavigate()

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

  useEffect(() => {
    loadStats()
  }, [])

  const handleRefresh = () => {
    loadStats()
  }

  if (loading) {
    return <div className="loading">Loading dashboard...</div>
  }

  if (error) {
    return (
      <div className="card">
        <div className="card-body">
          <p>Error loading dashboard: {error}</p>
          <button className="btn btn-primary" onClick={handleRefresh}>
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
        <button className="btn btn-secondary" onClick={handleRefresh}>
          Refresh
        </button>
      </div>

      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/students')}>
          <div className="stat-label">Total Students</div>
          <div className="stat-value">{stats.total_students}</div>
        </div>
        
        <div className="stat-card" onClick={() => navigate('/students?status=pending')}>
          <div className="stat-label">Pending Students</div>
          <div className="stat-value">{stats.pending_students}</div>
        </div>
        
        <div className="stat-card" onClick={() => navigate('/students?status=completed')}>
          <div className="stat-label">Completed Students</div>
          <div className="stat-value">{stats.completed_students}</div>
        </div>
        
        <div className="stat-card" onClick={() => navigate('/documents?status=pending_review')}>
          <div className="stat-label">Pending Documents</div>
          <div className="stat-value">{stats.pending_documents}</div>
        </div>
        
        <div className="stat-card">
          <div className="stat-label">Active Integrations</div>
          <div className="stat-value">{stats.active_integrations}</div>
        </div>
        
        <div className="stat-card">
          <div className="stat-label">Recent Registrations</div>
          <div className="stat-value">{stats.recent_registrations}</div>
        </div>
      </div>
    </div>
  )
}