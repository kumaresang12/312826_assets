import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { get_daily_report, get_attendance_records } from '../api-client'
import type { DailyReport, Attendance } from '../types'

export default function DailyPage() {
  const navigate = useNavigate()
  const [report, setReport] = useState<DailyReport | null>(null)
  const [recentAttendance, setRecentAttendance] = useState<Attendance[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0])

  const loadData = async () => {
    try {
      setLoading(true)
      const [reportData, recentData] = await Promise.all([
        get_daily_report(selectedDate),
        get_attendance_records({ page: 1, page_size: 10 })
      ])
      setReport(reportData)
      setRecentAttendance(recentData.items)
      setError('')
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [selectedDate])

  if (loading) {
    return <div className="loading">Loading dashboard...</div>
  }

  if (error) {
    return <div className="error">{error}</div>
  }

  if (!report) {
    return <div className="error">No report data available</div>
  }

  const getStatusBadge = (status: string) => {
    const badges = {
      'PRESENT': 'badge-success',
      'ABSENT': 'badge-error',
      'LATE': 'badge-warning',
      'EXCUSED': 'badge-info',
      'SICK': 'badge-warning'
    }
    return badges[status as keyof typeof badges] || 'badge-gray'
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <input
            type="date"
            className="form-input"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
          />
          <button className="btn btn-secondary" onClick={loadData}>
            Refresh
          </button>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card" style={{ cursor: 'pointer' }} onClick={() => navigate('/students')}>
          <div className="stat-number">{report.total_students}</div>
          <div className="stat-label">Total Students</div>
        </div>
        
        <div className="stat-card" style={{ cursor: 'pointer' }} onClick={() => navigate('/classes')}>
          <div className="stat-number">{report.classes.length}</div>
          <div className="stat-label">Total Classes</div>
        </div>
        
        <div className="stat-card" style={{ cursor: 'pointer' }} onClick={() => navigate('/attendance')}>
          <div className="stat-number">{report.present}</div>
          <div className="stat-label">Present Today</div>
        </div>
        
        <div className="stat-card">
          <div className="stat-number">{report.attendance_rate.toFixed(1)}%</div>
          <div className="stat-label">Attendance Rate</div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '2rem' }}>
        <div className="card">
          <div className="card-header">Class Attendance Summary</div>
          <div className="card-body">
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>Class</th>
                    <th>Present</th>
                    <th>Absent</th>
                    <th>Late</th>
                    <th>Rate</th>
                  </tr>
                </thead>
                <tbody>
                  {report.classes.map(cls => (
                    <tr key={cls.class_id} style={{ cursor: 'pointer' }} onClick={() => navigate(`/classes/${cls.class_id}`)}>
                      <td>{cls.class_name}</td>
                      <td>
                        <span className="badge badge-success">{cls.present}</span>
                      </td>
                      <td>
                        <span className="badge badge-error">{cls.absent}</span>
                      </td>
                      <td>
                        <span className="badge badge-warning">{cls.late}</span>
                      </td>
                      <td>{cls.attendance_rate.toFixed(1)}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">Recent Activity</div>
          <div className="card-body">
            {recentAttendance.length === 0 ? (
              <div className="empty-state">No recent attendance records</div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {recentAttendance.map(record => (
                  <div key={record.id} style={{ 
                    display: 'flex', 
                    justifyContent: 'space-between', 
                    alignItems: 'center',
                    padding: '0.5rem',
                    backgroundColor: 'var(--gray-50)',
                    borderRadius: 'var(--border-radius)'
                  }}>
                    <div>
                      <div style={{ fontWeight: '500' }}>{record.student_name}</div>
                      <div style={{ fontSize: '0.875rem', color: 'var(--gray-600)' }}>
                        {record.class_name} • {record.date}
                      </div>
                    </div>
                    <span className={`badge ${getStatusBadge(record.status)}`}>
                      {record.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '1rem', marginTop: '2rem' }}>
        <button className="btn btn-primary" onClick={() => navigate('/students')}>
          View All Students
        </button>
        <button className="btn btn-primary" onClick={() => navigate('/classes')}>
          View All Classes
        </button>
        <button className="btn btn-primary" onClick={() => navigate('/attendance')}>
          Take Attendance
        </button>
      </div>
    </div>
  )
}