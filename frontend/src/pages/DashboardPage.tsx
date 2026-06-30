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
  if (!stats) return <div className="error">No data available</div>

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <p className="page-description">Overview of applications and student enrollment</p>
      </div>

      <div className="stat-grid">
        <div className="stat-card" onClick={() => navigate('/applications')}>
          <div className="stat-label">Total Applications</div>
          <div className="stat-value">{stats.total_applications}</div>
        </div>

        <div className="stat-card" onClick={() => navigate('/applications?status=under_review')}>
          <div className="stat-label">Pending Review</div>
          <div className="stat-value">{stats.pending_review}</div>
        </div>

        <div className="stat-card" onClick={() => navigate('/applications?status=admitted')}>
          <div className="stat-label">Admitted Students</div>
          <div className="stat-value">{stats.admitted_students}</div>
        </div>

        <div className="stat-card" onClick={() => navigate('/students')}>
          <div className="stat-label">Enrolled Students</div>
          <div className="stat-value">{stats.enrolled_students}</div>
        </div>

        <div className="stat-card">
          <div className="stat-label">Documents Pending</div>
          <div className="stat-value">{stats.documents_pending}</div>
        </div>

        <div className="stat-card">
          <div className="stat-label">Avg Processing Days</div>
          <div className="stat-value">{Math.round(stats.avg_processing_days)}</div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Applications by Status</h2>
        </div>
        <div className="stat-grid">
          {Object.entries(stats.applications_by_status).map(([status, count]) => (
            <div key={status} className="stat-card" onClick={() => navigate(`/applications?status=${status}`)}>
              <div className="stat-label">{status.replace('_', ' ').toUpperCase()}</div>
              <div className="stat-value">{count}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}