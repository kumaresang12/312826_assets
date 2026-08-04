import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import type { DashboardStats, AttendanceResponse } from '../types'
import { get_dashboard_stats, get_recent_attendance } from '../api-client'
import DataTable, { Column } from '../components/DataTable'

function DashboardPage() {
  const navigate = useNavigate()
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [recentAttendance, setRecentAttendance] = useState<AttendanceResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadDashboard = async () => {
    try {
      setLoading(true)
      const [statsData, attendanceData] = await Promise.all([
        get_dashboard_stats(),
        get_recent_attendance(10)
      ])
      setStats(statsData)
      setRecentAttendance(attendanceData)
      setError(null)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadDashboard()
  }, [])

  const attendanceColumns: Column<AttendanceResponse>[] = [
    { key: 'date', header: 'Date' },
    { key: 'student_name', header: 'Student' },
    { key: 'roll_number', header: 'Roll Number' },
    { key: 'class_name', header: 'Class' },
    {
      key: 'status',
      header: 'Status',
      render: (value) => (
        <span className={`badge ${
          value === 'present' ? 'badge-success' : 
          value === 'absent' ? 'badge-danger' : 'badge-warning'
        }`}>
          {String(value)}
        </span>
      )
    }
  ]

  if (loading) return <div className="loading"><div className="spinner"></div></div>
  if (error) return <div className="error">Error: {error}</div>

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <p className="page-subtitle">Overview of attendance statistics and recent activity</p>
      </div>

      {stats && (
        <div className="stats-grid">
          <div className="stat-card" onClick={() => navigate('/classes')}>
            <div className="stat-label">Total Classes</div>
            <div className="stat-value">{stats.total_classes}</div>
          </div>
          <div className="stat-card" onClick={() => navigate('/students?status=present')}>
            <div className="stat-label">Present Today</div>
            <div className="stat-value">{stats.present_today}</div>
          </div>
          <div className="stat-card" onClick={() => navigate('/students?status=absent')}>
            <div className="stat-label">Absent Today</div>
            <div className="stat-value">{stats.absent_today}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Average Attendance</div>
            <div className="stat-value">{stats.average_percentage.toFixed(1)}%</div>
          </div>
        </div>
      )}

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Recent Attendance</h2>
          <button className="btn btn-secondary btn-sm" onClick={loadDashboard}>
            🔄 Refresh
          </button>
        </div>
        <div className="card-content">
          <DataTable data={recentAttendance} columns={attendanceColumns} />
        </div>
      </div>
    </div>
  )
}

export default DashboardPage