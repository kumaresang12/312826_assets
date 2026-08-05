import React, { useState, useEffect } from 'react'
import type { AttendanceTrends, ClassResponse } from '../types'
import { get_attendance_trends, get_classes } from '../api-client'

export default function TrendsPage() {
  const [trends, setTrends] = useState<AttendanceTrends | null>(null)
  const [classes, setClasses] = useState<ClassResponse[]>([])
  const [filters, setFilters] = useState({ class_id: '', days: 30 })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadData = async () => {
    try {
      setLoading(true)
      setError(null)
      const [trendsData, classesData] = await Promise.all([
        get_attendance_trends({
          class_id: filters.class_id || undefined,
          days: filters.days,
        }),
        get_classes(),
      ])
      setTrends(trendsData)
      setClasses(classesData)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [filters])

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="card">
        <p style={{ color: 'var(--error-color)' }}>Error: {error}</p>
        <button className="button button-primary" onClick={loadData}>
          Retry
        </button>
      </div>
    )
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Attendance Trends</h1>
        <p className="page-subtitle">View attendance patterns over time</p>
      </div>

      <div className="filters">
        <div className="form-group">
          <label className="form-label">Class</label>
          <select
            className="form-select"
            value={filters.class_id}
            onChange={(e) => setFilters({ ...filters, class_id: e.target.value })}
          >
            <option value="">All Classes</option>
            {classes.map((cls) => (
              <option key={cls.id} value={cls.id}>
                {cls.name} ({cls.grade}-{cls.section})
              </option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Days</label>
          <select
            className="form-select"
            value={filters.days}
            onChange={(e) => setFilters({ ...filters, days: Number(e.target.value) })}
          >
            <option value={7}>Last 7 days</option>
            <option value={30}>Last 30 days</option>
            <option value={60}>Last 60 days</option>
            <option value={90}>Last 90 days</option>
          </select>
        </div>
      </div>

      {trends && (
        <>
          <div className="stats-grid">
            <div className="stat-card success">
              <div className="stat-number">{trends.distribution.present}</div>
              <div className="stat-label">Total Present</div>
            </div>
            <div className="stat-card error">
              <div className="stat-number">{trends.distribution.absent}</div>
              <div className="stat-label">Total Absent</div>
            </div>
            <div className="stat-card warning">
              <div className="stat-number">{trends.distribution.leave}</div>
              <div className="stat-label">Total Leave</div>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h2 className="card-title">Daily Statistics</h2>
            </div>
            {trends.daily_stats.length > 0 ? (
              <table className="table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Present</th>
                    <th>Absent</th>
                    <th>Leave</th>
                    <th>Attendance %</th>
                  </tr>
                </thead>
                <tbody>
                  {trends.daily_stats.map((stat) => (
                    <tr key={stat.date}>
                      <td>{stat.date}</td>
                      <td>
                        <span className="badge badge-success">{stat.present}</span>
                      </td>
                      <td>
                        <span className="badge badge-error">{stat.absent}</span>
                      </td>
                      <td>
                        <span className="badge badge-warning">{stat.leave}</span>
                      </td>
                      <td>{stat.percentage.toFixed(1)}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div className="empty-state">
                <h3>No attendance data found</h3>
                <p>No records available for the selected period</p>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  )
}