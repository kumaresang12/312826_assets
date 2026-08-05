import React, { useState, useEffect } from 'react'
import type { AttendanceReport, ClassResponse } from '../types'
import { get_attendance_summary, get_classes } from '../api-client'

export default function AttendanceSummaryPage() {
  const [report, setReport] = useState<AttendanceReport | null>(null)
  const [classes, setClasses] = useState<ClassResponse[]>([])
  const [filters, setFilters] = useState({
    class_id: '',
    date_from: '',
    date_to: '',
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const loadClasses = async () => {
    try {
      const data = await get_classes()
      setClasses(data)
    } catch (err) {
      setError((err as Error).message)
    }
  }

  const generateReport = async () => {
    if (!filters.date_from || !filters.date_to) {
      setError('Please select start and end dates')
      return
    }

    try {
      setLoading(true)
      setError(null)
      const data = await get_attendance_summary({
        class_id: filters.class_id || undefined,
        date_from: filters.date_from,
        date_to: filters.date_to,
      })
      setReport(data)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadClasses()
  }, [])

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Attendance Reports</h1>
        <p className="page-subtitle">Generate and view attendance summaries</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Report Filters</h2>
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
              {classes.map(cls => (
                <option key={cls.id} value={cls.id}>
                  {cls.name} ({cls.grade}-{cls.section})
                </option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">From Date *</label>
            <input
              type="date"
              className="form-input"
              value={filters.date_from}
              onChange={(e) => setFilters({ ...filters, date_from: e.target.value })}
              max={filters.date_to || undefined}
              required
            />
          </div>
          <div className="form-group">
            <label className="form-label">To Date *</label>
            <input
              type="date"
              className="form-input"
              value={filters.date_to}
              onChange={(e) => setFilters({ ...filters, date_to: e.target.value })}
              min={filters.date_from || undefined}
              max={new Date().toISOString().split('T')[0]}
              required
            />
          </div>
          <button
            className="button button-primary"
            onClick={generateReport}
            disabled={loading}
            style={{ alignSelf: 'flex-end' }}
          >
            {loading ? 'Generating...' : 'Generate Report'}
          </button>
        </div>

        {error && (
          <div style={{ color: 'var(--error-color)', marginTop: '1rem' }}>
            {error}
          </div>
        )}
      </div>

      {loading && (
        <div className="loading">
          <div className="spinner"></div>
        </div>
      )}

      {report && (
        <>
          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-number">{report.summary.total_days}</div>
              <div className="stat-label">Total Days</div>
            </div>
            <div className="stat-card">
              <div className="stat-number">{report.summary.total_students}</div>
              <div className="stat-label">Total Students</div>
            </div>
            <div className="stat-card">
              <div className="stat-number">{report.summary.overall_percentage.toFixed(1)}%</div>
              <div className="stat-label">Overall Attendance</div>
            </div>
            <div className="stat-card success">
              <div className="stat-number">{report.summary.present_total || 0}</div>
              <div className="stat-label">Total Present</div>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h2 className="card-title">Class Statistics</h2>
            </div>
            {report.class_stats.length > 0 ? (
              <table className="table">
                <thead>
                  <tr>
                    <th>Class</th>
                    <th>Students</th>
                    <th>Attendance %</th>
                    <th>Present Days</th>
                    <th>Total Possible Days</th>
                  </tr>
                </thead>
                <tbody>
                  {report.class_stats.map((cls) => (
                    <tr key={cls.class_id}>
                      <td>{cls.class_name}</td>
                      <td>{cls.student_count}</td>
                      <td>
                        <span className={`badge ${
                          cls.attendance_percentage >= 90 ? 'badge-success' :
                          cls.attendance_percentage >= 75 ? 'badge-warning' : 'badge-error'
                        }`}>
                          {cls.attendance_percentage.toFixed(1)}%
                        </span>
                      </td>
                      <td>{cls.present_days || 0}</td>
                      <td>{cls.total_possible_days || 0}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div className="empty-state">
                <h3>No class data found</h3>
              </div>
            )}
          </div>

          <div className="card">
            <div className="card-header">
              <h2 className="card-title">Student Statistics</h2>
            </div>
            {report.student_stats.length > 0 ? (
              <table className="table">
                <thead>
                  <tr>
                    <th>Student</th>
                    <th>Roll Number</th>
                    <th>Class</th>
                    <th>Attendance %</th>
                    <th>Present</th>
                    <th>Absent</th>
                    <th>Leave</th>
                    <th>Total</th>
                  </tr>
                </thead>
                <tbody>
                  {report.student_stats.map((student) => (
                    <tr key={student.student_id}>
                      <td>{student.student_name}</td>
                      <td>{student.roll_number}</td>
                      <td>{student.class_name}</td>
                      <td>
                        <span className={`badge ${
                          student.attendance_percentage >= 90 ? 'badge-success' :
                          student.attendance_percentage >= 75 ? 'badge-warning' : 'badge-error'
                        }`}>
                          {student.attendance_percentage.toFixed(1)}%
                        </span>
                      </td>
                      <td>
                        <span className="badge badge-success">{student.present_days}</span>
                      </td>
                      <td>
                        <span className="badge badge-error">{student.absent_days}</span>
                      </td>
                      <td>
                        <span className="badge badge-warning">{student.leave_days}</span>
                      </td>
                      <td>{student.total_days}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div className="empty-state">
                <h3>No student data found</h3>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  )
}