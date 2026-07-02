import { useState, useEffect } from 'react'
import { get_dashboard_stats } from '../api-client'
import type { DashboardStats } from '../types'

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const loadStats = async () => {
      try {
        const data = await get_dashboard_stats()
        setStats(data)
      } catch (err) {
        setError((err as Error).message)
      } finally {
        setLoading(false)
      }
    }
    loadStats()
  }, [])

  if (loading) {
    return <div className="loading-state">Loading dashboard...</div>
  }

  if (error) {
    return <div className="error-message">Error: {error}</div>
  }

  if (!stats) {
    return <div className="empty-state">No data available</div>
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <p className="page-description">Overview of student attendance and compliance</p>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-number">{stats.total_students}</div>
          <div className="stat-label">Total Students</div>
        </div>

        <div className="stat-card">
          <div className="stat-number">{stats.active_students}</div>
          <div className="stat-label">Active Students</div>
        </div>

        <div className="stat-card">
          <div className="stat-number">{(stats.attendance_rate * 100).toFixed(1)}%</div>
          <div className="stat-label">Attendance Rate</div>
        </div>

        <div className="stat-card">
          <div className="stat-number">{stats.active_alerts}</div>
          <div className="stat-label">Active Alerts</div>
        </div>

        <div className="stat-card">
          <div className="stat-number">{stats.classes_today}</div>
          <div className="stat-label">Classes Today</div>
        </div>

        <div className="stat-card">
          <div className="stat-number">{stats.chronic_absenteeism_count}</div>
          <div className="stat-label">Chronic Absenteeism Cases</div>
        </div>

        <div className="stat-card">
          <div className="stat-number">{stats.certification_risk_count}</div>
          <div className="stat-label">Certification Risk</div>
        </div>

        <div className="stat-card">
          <div className="stat-number">{(stats.compliance_rate * 100).toFixed(1)}%</div>
          <div className="stat-label">Compliance Rate</div>
        </div>

        <div className="stat-card">
          <div className="stat-number">{stats.average_daily_attendance.toFixed(1)}</div>
          <div className="stat-label">Average Daily Attendance</div>
        </div>
      </div>
    </div>
  )
}