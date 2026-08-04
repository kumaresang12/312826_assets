import React, { useState, useEffect } from 'react'
import type { ClassResponse, ReportResponse } from '../types'
import { get_classes, get_attendance_report, export_attendance_report } from '../api-client'
import { REPORT_TYPE_OPTIONS, FORMAT_OPTIONS } from '../types'

function ExportPage() {
  const [classes, setClasses] = useState<ClassResponse[]>([])
  const [report, setReport] = useState<ReportResponse | null>(null)
  const [filters, setFilters] = useState({
    class_id: '',
    start_date: '',
    end_date: '',
    report_type: 'summary' as const
  })
  const [loading, setLoading] = useState(true)
  const [generating, setGenerating] = useState(false)
  const [exporting, setExporting] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  const loadClasses = async () => {
    try {
      setLoading(true)
      const data = await get_classes()
      setClasses(data)
      setError(null)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadClasses()
  }, [])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const generateReport = async () => {
    try {
      setGenerating(true)
      const data = await get_attendance_report(filters)
      setReport(data)
      setToast('Report generated successfully')
    } catch (e) {
      setToast((e as Error).message)
    } finally {
      setGenerating(false)
    }
  }

  const exportReport = async (format: 'csv' | 'pdf') => {
    try {
      setExporting(format)
      
      const blob = await export_attendance_report({
        ...filters,
        format
      })
      
      // Create download link
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `attendance-report-${new Date().toISOString().split('T')[0]}.${format}`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      window.URL.revokeObjectURL(url)
      
      setToast(`Report exported as ${format.toUpperCase()}`)
    } catch (e) {
      setToast((e as Error).message)
    } finally {
      setExporting(null)
    }
  }

  if (loading) return <div className="loading"><div className="spinner"></div></div>
  if (error) return <div className="error">Error: {error}</div>

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Reports</h1>
        <p className="page-subtitle">Generate and export attendance reports</p>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="form-label">Class</label>
          <select
            className="form-select"
            value={filters.class_id}
            onChange={(e) => setFilters({ ...filters, class_id: e.target.value })}
          >
            <option value="">All Classes</option>
            {classes.map(cls => (
              <option key={cls.id} value={cls.id}>
                {cls.name} {cls.section && `- ${cls.section}`}
              </option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="form-label">Start Date</label>
          <input
            type="date"
            className="form-input"
            value={filters.start_date}
            onChange={(e) => setFilters({ ...filters, start_date: e.target.value })}
          />
        </div>
        <div className="filter-group">
          <label className="form-label">End Date</label>
          <input
            type="date"
            className="form-input"
            value={filters.end_date}
            onChange={(e) => setFilters({ ...filters, end_date: e.target.value })}
          />
        </div>
        <div className="filter-group">
          <label className="form-label">Report Type</label>
          <select
            className="form-select"
            value={filters.report_type}
            onChange={(e) => setFilters({ ...filters, report_type: e.target.value as any })}
          >
            {REPORT_TYPE_OPTIONS.map(type => (
              <option key={type} value={type}>{type}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="form-label">Actions</label>
          <button 
            className="btn btn-primary"
            onClick={generateReport}
            disabled={generating}
          >
            {generating ? 'Generating...' : 'Generate Report'}
          </button>
        </div>
      </div>

      {report && (
        <>
          <div className="card" style={{ marginBottom: '24px' }}>
            <div className="card-header">
              <h2 className="card-title">Report Summary</h2>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  className="btn btn-secondary"
                  onClick={() => exportReport('csv')}
                  disabled={exporting === 'csv'}
                >
                  {exporting === 'csv' ? 'Exporting...' : 'Export CSV'}
                </button>
                <button
                  className="btn btn-secondary"
                  onClick={() => exportReport('pdf')}
                  disabled={exporting === 'pdf'}
                >
                  {exporting === 'pdf' ? 'Exporting...' : 'Export PDF'}
                </button>
              </div>
            </div>
            <div className="card-content">
              <div className="stats-grid">
                <div className="stat-card">
                  <div className="stat-label">Total Students</div>
                  <div className="stat-value">{report.summary.total_students}</div>
                </div>
                <div className="stat-card">
                  <div className="stat-label">Total Days</div>
                  <div className="stat-value">{report.summary.total_days}</div>
                </div>
                <div className="stat-card">
                  <div className="stat-label">Average Attendance</div>
                  <div className="stat-value">{report.summary.average_attendance.toFixed(1)}%</div>
                </div>
                {report.summary.present_count !== undefined && (
                  <div className="stat-card">
                    <div className="stat-label">Total Present</div>
                    <div className="stat-value">{report.summary.present_count}</div>
                  </div>
                )}
                {report.summary.absent_count !== undefined && (
                  <div className="stat-card">
                    <div className="stat-label">Total Absent</div>
                    <div className="stat-value">{report.summary.absent_count}</div>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h2 className="card-title">Student Details</h2>
            </div>
            <div className="card-content">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Student Name</th>
                    <th>Roll Number</th>
                    <th>Present Days</th>
                    <th>Absent Days</th>
                    <th>Attendance %</th>
                  </tr>
                </thead>
                <tbody>
                  {report.data.map(student => (
                    <tr key={student.student_id}>
                      <td>{student.student_name}</td>
                      <td>{student.roll_number}</td>
                      <td>{student.present_days}</td>
                      <td>{student.absent_days}</td>
                      <td>
                        <span className={`badge ${
                          student.percentage >= 90 ? 'badge-success' : 
                          student.percentage >= 75 ? 'badge-warning' : 'badge-danger'
                        }`}>
                          {student.percentage.toFixed(1)}%
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {toast && (
        <div className={`toast ${toast.includes('Error') ? 'error' : ''}`}>
          {toast}
        </div>
      )}
    </div>
  )
}

export default ExportPage