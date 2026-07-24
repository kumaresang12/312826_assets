import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { get_attendance_summary, get_attendance_records } from '../api-client'
import type { AttendanceSummaryResponse, AttendanceResponse } from '../types'

export default function AttendanceSummaryPage() {
  const [summary, setSummary] = useState<AttendanceSummaryResponse | null>(null)
  const [recentAttendance, setRecentAttendance] = useState<AttendanceResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState<string | null>(null)
  const navigate = useNavigate()

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    setLoading(true)
    try {
      const [summaryResponse, recentResponse] = await Promise.all([
        get_attendance_summary(),
        get_attendance_records({ page: 1, page_size: 5 })
      ])
      setSummary(summaryResponse)
      setRecentAttendance(recentResponse.attendance)
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return <div className="loading">Loading dashboard...</div>
  }

  if (!summary) {
    return <div className="empty-state">No attendance data available</div>
  }

  const pendingRequestsCount = 0 // This would come from absence requests API

  return (
    <div>
      <h1 className="card-title" style={{ marginBottom: '2rem' }}>Dashboard</h1>

      <div className="stats-grid">
        <div
          className="stat-card"
          onClick={() => navigate('/attendance')}
        >
          <div className="stat-value">{summary.attendance_percentage.toFixed(1)}%</div>
          <div className="stat-label">Overall Attendance Rate</div>
        </div>

        <div className="stat-card">
          <div className="stat-value">{summary.total_days}</div>
          <div className="stat-label">Total School Days</div>
        </div>

        <div className="stat-card">
          <div className="stat-value">{summary.present_days}</div>
          <div className="stat-label">Present Days</div>
        </div>

        <div className="stat-card">
          <div className="stat-value">{summary.absent_days}</div>
          <div className="stat-label">Absent Days</div>
        </div>

        <div className="stat-card">
          <div className="stat-value">{summary.late_days}</div>
          <div className="stat-label">Late Days</div>
        </div>

        <div
          className="stat-card"
          onClick={() => navigate('/absence-requests?status=pending')}
        >
          <div className="stat-value">{pendingRequestsCount}</div>
          <div className="stat-label">Pending Requests</div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Recent Activity</h2>
          <button
            className="btn btn-secondary"
            onClick={() => navigate('/attendance')}
          >
            View All
          </button>
        </div>
        
        {recentAttendance.length > 0 ? (
          <div style={{ overflowX: 'auto' }}>
            <table className="table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Student</th>
                  <th>Status</th>
                  <th>Class</th>
                </tr>
              </thead>
              <tbody>
                {recentAttendance.map(record => (
                  <tr
                    key={record.id}
                    onClick={() => navigate(`/students/${record.student_id}`)}
                    style={{ cursor: 'pointer' }}
                  >
                    <td>{record.date}</td>
                    <td>{record.student_name}</td>
                    <td>
                      <span className={`status-pill status-${record.status}`}>
                        {record.status}
                      </span>
                    </td>
                    <td>{record.class_name}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="empty-state">
            <div className="empty-state-title">No recent activity</div>
            <p>Attendance records will appear here once students are marked.</p>
          </div>
        )}
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Summary Period</h2>
        </div>
        <p>
          <strong>From:</strong> {summary.period_from} <br />
          <strong>To:</strong> {summary.period_to}
        </p>
      </div>

      {toast && (
        <div className="toast">
          {toast}
          <button
            style={{ marginLeft: '1rem', background: 'none', border: 'none', color: 'white' }}
            onClick={() => setToast(null)}
          >
            ×
          </button>
        </div>
      )}
    </div>
  )
}