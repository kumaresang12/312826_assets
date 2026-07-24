import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { get_dashboard_overview } from '../api-client'
import type { DashboardOverviewResponse, DashboardOverviewParams } from '../types'
import { DATE_RANGE_OPTIONS } from '../types'

export default function DashboardPage() {
  const navigate = useNavigate()
  const [data, setData] = useState<DashboardOverviewResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filters, setFilters] = useState<DashboardOverviewParams>({
    date_range: '30d'
  })

  const loadData = async (params: DashboardOverviewParams) => {
    try {
      setLoading(true)
      setError(null)
      const response = await get_dashboard_overview(params)
      setData(response)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData(filters)
  }, [filters])

  const handleRefresh = () => {
    loadData(filters)
  }

  if (loading) return <div className="loading">Loading dashboard...</div>
  if (error) return <div className="error">Error: {error}</div>
  if (!data) return <div className="empty-state">No data available</div>

  return (
    <div>
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Dashboard Filters</h2>
          <button className="btn btn-secondary btn-sm" onClick={handleRefresh}>
            Refresh
          </button>
        </div>
        <div className="card-body">
          <div className="filters">
            <div className="filter-group">
              <label className="filter-label">Department</label>
              <input
                type="text"
                className="input"
                placeholder="Filter by department"
                value={filters.department || ''}
                onChange={e => setFilters({ ...filters, department: e.target.value || undefined })}
              />
            </div>
            <div className="filter-group">
              <label className="filter-label">Date Range</label>
              <select
                className="select"
                value={filters.date_range || '30d'}
                onChange={e => setFilters({ ...filters, date_range: e.target.value as any })}
              >
                <option value="">All Time</option>
                {DATE_RANGE_OPTIONS.map(option => (
                  <option key={option} value={option}>{option}</option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-value">{data.total_employees}</div>
          <div className="stat-label">Total Employees</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{data.total_assignments}</div>
          <div className="stat-label">Total Assignments</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/assignments?status=COMPLETED')}>
          <div className="stat-value">{data.completed_assignments}</div>
          <div className="stat-label">Completed Assignments</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/assignments?status=OVERDUE')}>
          <div className="stat-value">{data.overdue_assignments}</div>
          <div className="stat-label">Overdue Assignments</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{data.completion_rate.toFixed(1)}%</div>
          <div className="stat-label">Completion Rate</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{data.on_time_completion_rate.toFixed(1)}%</div>
          <div className="stat-label">On Time Completion Rate</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{data.avg_completion_days.toFixed(1)}</div>
          <div className="stat-label">Avg Completion Days</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{data.upcoming_due_7_days}</div>
          <div className="stat-label">Due in 7 Days</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{data.active_courses}</div>
          <div className="stat-label">Active Courses</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{data.active_rules}</div>
          <div className="stat-label">Active Rules</div>
        </div>
      </div>
    </div>
  )
}