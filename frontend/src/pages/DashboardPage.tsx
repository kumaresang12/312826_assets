import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { get_dashboard_stats } from '../api-client'
import type { DashboardStatsResponse } from '../types'

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const navigate = useNavigate()

  useEffect(() => {
    const loadStats = async () => {
      try {
        const data = await get_dashboard_stats()
        setStats(data)
      } catch (e) {
        setError((e as Error).message)
      } finally {
        setLoading(false)
      }
    }
    loadStats()
  }, [])

  if (loading) return <div className="loading">Loading dashboard...</div>
  if (error) return <div className="error">Error: {error}</div>
  if (!stats) return null

  return (
    <div>
      <div className="page-header">
        <h2 className="page-title">Migration Dashboard</h2>
      </div>

      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/services')}>
          <div className="stat-value">{stats.total_services}</div>
          <div className="stat-label">Total Services</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/services')}>
          <div className="stat-value">{stats.completed_services}</div>
          <div className="stat-label">Completed Services</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/services')}>
          <div className="stat-value">{stats.in_progress_services}</div>
          <div className="stat-label">In Progress Services</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/services')}>
          <div className="stat-value">{stats.overall_progress_percentage}%</div>
          <div className="stat-label">Overall Progress</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/milestones')}>
          <div className="stat-value">{stats.total_milestones}</div>
          <div className="stat-label">Total Milestones</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/milestones')}>
          <div className="stat-value">{stats.completed_milestones}</div>
          <div className="stat-label">Completed Milestones</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/milestones?status=overdue')}>
          <div className="stat-value">{stats.overdue_milestones}</div>
          <div className="stat-label">Overdue Milestones</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/deployments')}>
          <div className="stat-value">{stats.recent_deployments}</div>
          <div className="stat-label">Recent Deployments</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/deployments')}>
          <div className="stat-value">{stats.successful_deployments}</div>
          <div className="stat-label">Successful Deployments</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/deployments?status=failed')}>
          <div className="stat-value">{stats.failed_deployments}</div>
          <div className="stat-label">Failed Deployments</div>
        </div>
      </div>
    </div>
  )
}