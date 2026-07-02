import { useState, useEffect } from 'react'
import { get_dashboard_stats } from '../api-client'
import type { DashboardStatsResponse } from '../types'

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filters, setFilters] = useState({ campus_id: '', date_from: '', date_to: '' })

  useEffect(() => {
    loadStats()
  }, [filters])

  const loadStats = async () => {
    try {
      setLoading(true)
      const cleanFilters = Object.fromEntries(
        Object.entries(filters).filter(([, v]) => v !== '')
      )
      const data = await get_dashboard_stats(cleanFilters)
      setStats(data)
      setError(null)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleFilterChange = (key: string, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value }))
  }

  if (loading && !stats) {
    return <div className="loading">Loading dashboard...</div>
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <p className="page-subtitle">School attendance overview and statistics</p>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Campus</label>
          <select
            className="select"
            value={filters.campus_id}
            onChange={(e) => handleFilterChange('campus_id', e.target.value)}
          >
            <option value="">All Campuses</option>
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Date From</label>
          <input
            type="date"
            className="input"
            value={filters.date_from}
            onChange={(e) => handleFilterChange('date_from', e.target.value)}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Date To</label>
          <input
            type="date"
            className="input"
            value={filters.date_to}
            onChange={(e) => handleFilterChange('date_to', e.target.value)}
          />
        </div>
      </div>

      {error && (
        <div className="toast toast-error">
          <strong>Error:</strong> {error}
        </div>
      )}

      {stats && (
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-label">Total Students</div>
            <div className="stat-value">{stats.total_students.toLocaleString()}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Present Today</div>
            <div className="stat-value" style={{ color: 'var(--success)' }}>
              {stats.present_today.toLocaleString()}
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Absent Today</div>
            <div className="stat-value" style={{ color: 'var(--error)' }}>
              {stats.absent_today.toLocaleString()}
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Tardy Today</div>
            <div className="stat-value" style={{ color: 'var(--warning)' }}>
              {stats.tardy_today.toLocaleString()}
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Attendance Rate</div>
            <div className="stat-value">
              {stats.attendance_rate.toFixed(1)}%
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Chronic Absenteeism Rate</div>
            <div className="stat-value" style={{ color: 'var(--error)' }}>
              {stats.chronic_absenteeism_rate.toFixed(1)}%
            </div>
          </div>
        </div>
      )}
    </div>
  )
}