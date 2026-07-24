import { useState, useEffect } from 'react'
import { get_dashboard_overview } from '../api-client'
import type { DashboardOverviewResponse } from '../types'

export default function OverviewPage() {
  const [data, setData] = useState<DashboardOverviewResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true)
        setError(null)
        const response = await get_dashboard_overview()
        setData(response)
      } catch (e) {
        setError((e as Error).message)
      } finally {
        setLoading(false)
      }
    }
    loadData()
  }, [])

  if (loading) return <div className="loading">Loading overview...</div>
  if (error) return <div className="error">Error: {error}</div>
  if (!data) return <div className="empty-state">No data available</div>

  return (
    <div>
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">System Overview</h2>
        </div>
        <div className="card-body">
          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-value">{data.total_employees}</div>
              <div className="stat-label">Total Employees</div>
            </div>
            <div className="stat-card">
              <div className="stat-value">{data.total_assignments}</div>
              <div className="stat-label">Total Assignments</div>
            </div>
            <div className="stat-card">
              <div className="stat-value">{data.completed_assignments}</div>
              <div className="stat-label">Completed Assignments</div>
            </div>
            <div className="stat-card">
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
              <div className="stat-label">Average Completion Days</div>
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
      </div>
    </div>
  )
}