import { useState, useEffect } from 'react'
import { get_attendance_summary_report, get_students, get_classes } from '../api-client'
import type { AttendanceSummaryReport, AttendanceSummaryParams, StudentResponse, ClassResponse } from '../types'

export default function AttendanceSummaryPage() {
  const [report, setReport] = useState<AttendanceSummaryReport | null>(null)
  const [students, setStudents] = useState<StudentResponse[]>([])
  const [classes, setClasses] = useState<ClassResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState<AttendanceSummaryParams>({})
  const [toast, setToast] = useState<string | null>(null)

  useEffect(() => {
    loadData()
    loadStudentsAndClasses()
  }, [])

  useEffect(() => {
    loadData()
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const loadData = async () => {
    setLoading(true)
    try {
      const response = await get_attendance_summary_report(filters)
      setReport(response)
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadStudentsAndClasses = async () => {
    try {
      const [studentsRes, classesRes] = await Promise.all([
        get_students(),
        get_classes()
      ])
      setStudents(studentsRes.students)
      setClasses(classesRes.classes)
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const exportCSV = async () => {
    try {
      await get_attendance_summary_report({ ...filters, format: 'csv' })
      setToast('CSV export initiated - check your downloads')
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  if (loading) {
    return (
      <div className="loading-skeleton">
        <div>Loading attendance summary...</div>
      </div>
    )
  }

  return (
    <div>
      <div className="page-header">
        <h1>Attendance Summary</h1>
        <div className="page-actions">
          <button className="btn" onClick={() => loadData()}>
            Refresh
          </button>
          <button className="btn btn-primary" onClick={exportCSV}>
            Export CSV
          </button>
        </div>
      </div>

      <div className="filters-section">
        <div className="filters-row">
          <div className="filter-group">
            <label className="filter-label">Student</label>
            <select
              className="select"
              value={filters.student_id || ''}
              onChange={(e) => setFilters({ ...filters, student_id: e.target.value || undefined })}
            >
              <option value="">All students</option>
              {students.map((student) => (
                <option key={student.id} value={student.id}>
                  {student.first_name} {student.last_name}
                </option>
              ))}
            </select>
          </div>

          <div className="filter-group">
            <label className="filter-label">Class</label>
            <select
              className="select"
              value={filters.class_id || ''}
              onChange={(e) => setFilters({ ...filters, class_id: e.target.value || undefined })}
            >
              <option value="">All classes</option>
              {classes.map((cls) => (
                <option key={cls.id} value={cls.id}>
                  {cls.name}
                </option>
              ))}
            </select>
          </div>

          <div className="filter-group">
            <label className="filter-label">Date From</label>
            <input
              type="date"
              className="input"
              value={filters.date_from || ''}
              onChange={(e) => setFilters({ ...filters, date_from: e.target.value || undefined })}
            />
          </div>

          <div className="filter-group">
            <label className="filter-label">Date To</label>
            <input
              type="date"
              className="input"
              value={filters.date_to || ''}
              onChange={(e) => setFilters({ ...filters, date_to: e.target.value || undefined })}
            />
          </div>
        </div>
      </div>

      {report && (
        <>
          <div style={{ 
            display: 'grid', 
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', 
            gap: '20px', 
            marginBottom: '24px' 
          }}>
            <div className="filters-section" style={{ textAlign: 'center', padding: '20px' }}>
              <div style={{ fontSize: '24px', fontWeight: '600', color: 'var(--accent-blue)' }}>
                {report.summary.total_sessions}
              </div>
              <div style={{ color: 'var(--text-secondary)' }}>Total Sessions</div>
            </div>

            <div className="filters-section" style={{ textAlign: 'center', padding: '20px' }}>
              <div style={{ fontSize: '24px', fontWeight: '600', color: 'var(--success)' }}>
                {report.summary.present_count}
              </div>
              <div style={{ color: 'var(--text-secondary)' }}>Present</div>
            </div>

            <div className="filters-section" style={{ textAlign: 'center', padding: '20px' }}>
              <div style={{ fontSize: '24px', fontWeight: '600', color: 'var(--error)' }}>
                {report.summary.absent_count}
              </div>
              <div style={{ color: 'var(--text-secondary)' }}>Absent</div>
            </div>

            <div className="filters-section" style={{ textAlign: 'center', padding: '20px' }}>
              <div style={{ fontSize: '24px', fontWeight: '600', color: 'var(--warning)' }}>
                {report.summary.late_count}
              </div>
              <div style={{ color: 'var(--text-secondary)' }}>Late</div>
            </div>

            <div className="filters-section" style={{ textAlign: 'center', padding: '20px' }}>
              <div style={{ fontSize: '24px', fontWeight: '600', color: 'var(--accent-blue)' }}>
                {(report.summary.attendance_rate * 100).toFixed(1)}%
              </div>
              <div style={{ color: 'var(--text-secondary)' }}>Attendance Rate</div>
            </div>
          </div>

          {report.daily_breakdown && report.daily_breakdown.length > 0 && (
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Present</th>
                    <th>Absent</th>
                    <th>Late</th>
                    <th>Total</th>
                  </tr>
                </thead>
                <tbody>
                  {report.daily_breakdown.map((day, index) => {
                    const total = day.present + day.absent + day.late
                    return (
                      <tr key={index}>
                        <td>{new Date(day.date).toLocaleDateString()}</td>
                        <td>
                          <span className="status-pill status-present">
                            {day.present}
                          </span>
                        </td>
                        <td>
                          <span className="status-pill status-absent">
                            {day.absent}
                          </span>
                        </td>
                        <td>
                          <span className="status-pill status-late">
                            {day.late}
                          </span>
                        </td>
                        <td>{total}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      {!report && !loading && (
        <div className="empty-state">
          <div className="empty-state-text">No attendance data available</div>
          <div className="empty-state-subtext">
            Try adjusting your filters or check if there are any attendance records.
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('success') ? 'success' : 'error'}`}>
          {toast}
        </div>
      )}
    </div>
  )
}