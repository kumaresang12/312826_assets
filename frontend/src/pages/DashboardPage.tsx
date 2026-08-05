import React, { useState, useEffect } from 'react'
import type { DashboardStats, AttendanceTrends, ClassResponse } from '../types'
import { get_dashboard_stats, get_attendance_trends, get_classes } from '../api-client'

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [trends, setTrends] = useState<AttendanceTrends | null>(null)
  const [classes, setClasses] = useState<ClassResponse[]>([])
  const [filters, setFilters] = useState({ class_id: '', date: '' })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadData = async () => {
    try {
      setLoading(true)
      setError(null)
      const [statsData, trendsData, classesData] = await Promise.all([
        get_dashboard_stats(filters.class_id ? { class_id: filters.class_id } : {}),
        get_attendance_trends(filters.class_id ? { class_id: filters.class_id } : {}),
        get_classes(),
      ])
      setStats(statsData)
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
        <p className="text-error">Error: {error}</p>
        <button className="button button-primary" onClick={loadData}>
          Retry
        </button>
      </div>
    )
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <p className="page-subtitle">Overview of attendance statistics</p>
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
          <label className="form-label">Date</label>
          <input
            type="date"
            className="form-input"
            value={filters.date}
            onChange={(e) => setFilters({ ...filters, date: e.target.value })}
          />
        </div>
      </div>

      {stats && (
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-number">{stats.total_students}</div>
            <div className="stat-label">Total Students</div>
          </div>
          <div className="stat-card success">
            <div className="stat-number">{stats.present_today}</div>
            <div className="stat-label">Present Today</div>
          </div>
          <div className="stat-card error">
            <div className="stat-number">{stats.absent_today}</div>
            <div className="stat-label">Absent Today</div>
          </div>
          <div className="stat-card warning">
            <div className="stat-number">{stats.on_leave_today}</div>
            <div className="stat-label">On Leave Today</div>
          </div>
        </div>
      )}

      {trends && (
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Attendance Overview</h2>
          </div>
          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-number">{stats?.attendance_percentage.toFixed(1)}%</div>
              <div className="stat-label">Overall Attendance</div>
            </div>
            <div className="stat-card success">
              <div className="stat-number">{trends.distribution.present}</div>
              <div className="stat-label">Total Present Days</div>
            </div>
            <div className="stat-card error">
              <div className="stat-number">{trends.distribution.absent}</div>
              <div className="stat-label">Total Absent Days</div>
            </div>
            <div className="stat-card warning">
              <div className="stat-number">{trends.distribution.leave}</div>
              <div className="stat-label">Total Leave Days</div>
            </div>
          </div>
        </div>
      )}

      {stats?.recent_attendance && stats.recent_attendance.length > 0 && (
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Recent Attendance</h2>
          </div>
          <table className="table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Student</th>
                <th>Roll Number</th>
                <th>Class</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {stats.recent_attendance.map((record) => (
                <tr key={record.id}>
                  <td>{record.date}</td>
                  <td>{record.student_name}</td>
                  <td>{record.student_roll_number}</td>
                  <td>{record.class_name}</td>
                  <td>
                    <span className={`badge ${
                      record.status === 'present' ? 'badge-success' :
                      record.status === 'absent' ? 'badge-error' : 'badge-warning'
                    }`}>
                      {record.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}