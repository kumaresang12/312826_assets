import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { get_dashboard_stats } from '../api-client'
import type { DashboardStats } from '../types'

export function DashboardPage() {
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
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Dashboard</h1>
        </div>
        <div className="loading">Loading dashboard...</div>
      </div>
    )
  }

  if (error) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Dashboard</h1>
          <button onClick={handleRefresh} className="refresh-btn">
            🔄 Refresh
          </button>
        </div>
        <div className="card">
          <p>Error loading dashboard: {error}</p>
        </div>
      </div>
    )
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <button onClick={handleRefresh} className="refresh-btn">
          🔄 Refresh
        </button>
      </div>
      
      <div className="stats-grid">
        <div 
          className="stat-card" 
          onClick={() => navigate('/employees')}
        >
          <div className="stat-value">{stats?.total_employees || 0}</div>
          <div className="stat-label">Total Employees</div>
        </div>
        
        <div 
          className="stat-card"
          onClick={() => navigate('/employees?status=pending')}
        >
          <div className="stat-value">{stats?.pending_employees || 0}</div>
          <div className="stat-label">Pending Onboarding</div>
        </div>
        
        <div 
          className="stat-card"
          onClick={() => navigate('/employees?status=in_progress')}
        >
          <div className="stat-value">{stats?.in_progress_employees || 0}</div>
          <div className="stat-label">In Progress</div>
        </div>
        
        <div 
          className="stat-card"
          onClick={() => navigate('/employees?status=completed')}
        >
          <div className="stat-value">{stats?.completed_employees || 0}</div>
          <div className="stat-label">Completed</div>
        </div>
        
        <div className="stat-card">
          <div className="stat-value">{stats?.total_tasks || 0}</div>
          <div className="stat-label">Total Tasks</div>
        </div>
        
        <div 
          className="stat-card"
          onClick={() => navigate('/tasks?status=overdue')}
        >
          <div className="stat-value">{stats?.overdue_tasks || 0}</div>
          <div className="stat-label">Overdue Tasks</div>
        </div>
        
        <div className="stat-card">
          <div className="stat-value">{stats?.pending_documents || 0}</div>
          <div className="stat-label">Pending Documents</div>
        </div>
        
        <div className="stat-card">
          <div className="stat-value">{stats?.average_completion_days?.toFixed(1) || '0.0'}</div>
          <div className="stat-label">Avg. Completion Days</div>
        </div>
      </div>
    </div>
  )
}