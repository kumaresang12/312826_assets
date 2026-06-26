import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { get_dashboard_stats } from '../api-client'
import type { DashboardStats } from '../types'

export default function DashboardPage() {
  const navigate = useNavigate()
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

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
  if (error) return <div className="error">Error loading dashboard: {error}</div>
  if (!stats) return null

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <p className="page-description">Student onboarding platform overview</p>
      </div>

      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/students')}>
          <div className="stat-value">{stats.total_students.toLocaleString()}</div>
          <div className="stat-label">Total Students</div>
        </div>
        
        <div className="stat-card" onClick={() => navigate('/students?status=active')}>
          <div className="stat-value">{stats.active_students.toLocaleString()}</div>
          <div className="stat-label">Active Students</div>
        </div>
        
        <div className="stat-card" onClick={() => navigate('/documents?status=pending')}>
          <div className="stat-value">{stats.pending_documents.toLocaleString()}</div>
          <div className="stat-label">Pending Documents</div>
        </div>
        
        <div className="stat-card" onClick={() => navigate('/registrations')}>
          <div className="stat-value">{stats.current_registrations.toLocaleString()}</div>
          <div className="stat-label">Current Registrations</div>
        </div>
        
        <div className="stat-card">
          <div className="stat-value">{Math.round(stats.completion_rate)}%</div>
          <div className="stat-label">Completion Rate</div>
        </div>
      </div>
    </div>
  )
}