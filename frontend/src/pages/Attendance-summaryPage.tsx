import React, { useState, useEffect } from 'react'
import DataTable from '../components/DataTable'
import { get_attendance_summary } from '../api-client'
import type { AttendanceSummaryResponse, AttendanceSummaryParams } from '../types'

export default function AttendanceSummaryPage() {
  const [summaryData, setSummaryData] = useState<AttendanceSummaryResponse[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [filters, setFilters] = useState<AttendanceSummaryParams>({
    date_from: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    date_to: new Date().toISOString().split('T')[0],
    class_section: ''
  })

  useEffect(() => {
    if (filters.date_from && filters.date_to) {
      loadSummary()
    }
  }, [])

  const loadSummary = async () => {
    try {
      setLoading(true)
      setError(null)
      const params = {
        date_from: filters.date_from,
        date_to: filters.date_to,
        ...(filters.class_section && { class_section: filters.class_section })
      }
      const data = await get_attendance_summary(params)
      setSummaryData(data)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleGenerateReport = () => {
    if (!filters.date_from || !filters.date_to) {
      setError('Please select both start and end dates')
      return
    }
    loadSummary()
  }

  const getAttendanceRateColor = (rate: number) => {
    if (rate >= 90) return 'badge-success'
    if (rate >= 70) return 'badge-warning'
    return 'badge-danger'
  }

  const columns = [
    { key: 'student_name' as keyof AttendanceSummaryResponse, header: 'Student Name' },
    { key: 'class_section' as keyof AttendanceSummaryResponse, header: 'Class' },
    { key: 'total_days' as keyof AttendanceSummaryResponse, header: 'Total Days' },
    { key: 'present_days' as keyof AttendanceSummaryResponse, header: 'Present' },
    { key: 'absent_days' as keyof AttendanceSummaryResponse, header: 'Absent' },
    { key: 'late_days' as keyof AttendanceSummaryResponse, header: 'Late' },
    { 
      key: 'attendance_rate' as keyof AttendanceSummaryResponse, 
      header: 'Attendance Rate',
      render: (value: AttendanceSummaryResponse[keyof AttendanceSummaryResponse]) => (
        <span className={`badge ${getAttendanceRateColor(Number(value))}`}>
          {Number(value).toFixed(1)}%
        </span>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Attendance Reports</h1>
        <p className="page-subtitle">View attendance summaries and statistics</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Attendance Summary Report</h2>
          <button 
            className="btn btn-primary"
            onClick={handleGenerateReport}
            disabled={loading}
          >
            {loading ? 'Generating...' : 'Generate Report'}
          </button>
        </div>
        
        <div className="card-content">
          <div className="filters">
            <div className="input-group">
              <label className="label">From Date</label>
              <input 
                type="date"
                className="input"
                value={filters.date_from}
                onChange={(e) => setFilters(prev => ({ ...prev, date_from: e.target.value }))}
              />
            </div>
            
            <div className="input-group">
              <label className="label">To Date</label>
              <input 
                type="date"
                className="input"
                value={filters.date_to}
                onChange={(e) => setFilters(prev => ({ ...prev, date_to: e.target.value }))}
              />
            </div>
            
            <div className="input-group">
              <label className="label">Class</label>
              <select 
                className="select"
                value={filters.class_section || ''}
                onChange={(e) => setFilters(prev => ({ ...prev, class_section: e.target.value }))}
              >
                <option value="">All Classes</option>
                <option value="1A">1A</option>
                <option value="1B">1B</option>
                <option value="2A">2A</option>
                <option value="2B">2B</option>
              </select>
            </div>
          </div>

          {error && <div className="error">{error}</div>}

          {summaryData.length > 0 && (
            <div className="stats-grid">
              <div className="stat-card">
                <div className="stat-label">Total Students</div>
                <div className="stat-value">{summaryData.length}</div>
              </div>
              <div className="stat-card">
                <div className="stat-label">Average Attendance</div>
                <div className="stat-value">
                  {(summaryData.reduce((sum, s) => sum + s.attendance_rate, 0) / summaryData.length).toFixed(1)}%
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-label">High Attendance (≥90%)</div>
                <div className="stat-value">
                  {summaryData.filter(s => s.attendance_rate >= 90).length}
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-label">Low Attendance (&lt;70%)</div>
                <div className="stat-value">
                  {summaryData.filter(s => s.attendance_rate < 70).length}
                </div>
              </div>
            </div>
          )}
          
          <DataTable 
            data={summaryData}
            columns={columns}
            loading={loading}
            emptyMessage="No attendance data found. Please select a date range and generate a report."
          />
        </div>
      </div>
    </div>
  )
}