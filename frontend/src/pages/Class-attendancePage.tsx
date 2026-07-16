import { useState, useEffect } from 'react'
import type { ClassAttendanceResponse, ClassResponse } from '../types'
import { get_class_attendance_report, get_classes } from '../api-client'

export default function ClassAttendancePage() {
  const [report, setReport] = useState<ClassAttendanceResponse | null>(null)
  const [classes, setClasses] = useState<ClassResponse[]>([])
  const [loading, setLoading] = useState(false)
  const [filters, setFilters] = useState({
    class_id: '',
    date_from: '',
    date_to: ''
  })
  const [toast, setToast] = useState<string | null>(null)

  const loadClasses = async () => {
    try {
      const response = await get_classes()
      setClasses(response.data)
    } catch (error) {
      console.error('Failed to load classes:', error)
    }
  }

  useEffect(() => {
    loadClasses()
  }, [])

  const handleGenerate = async () => {
    if (!filters.class_id) {
      setToast('Please select a class')
      return
    }

    try {
      setLoading(true)
      const params = {
        class_id: filters.class_id,
        ...(filters.date_from && { date_from: filters.date_from }),
        ...(filters.date_to && { date_to: filters.date_to })
      }
      const response = await get_class_attendance_report(params)
      setReport(response)
      setToast('Report generated successfully')
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case 'present': return 'badge-green'
      case 'late': return 'badge-yellow'
      case 'absent': return 'badge-red'
      case 'excused_absent': return 'badge-blue'
      default: return 'badge-gray'
    }
  }

  return (
    <>
      <div className="page-header">
        <h1 className="page-title">Class Attendance Report</h1>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Report Filters</h2>
        </div>
        <div className="card-body">
          <div className="form-grid form-grid-2">
            <div className="form-group">
              <label className="form-label">Class *</label>
              <select 
                className="form-select"
                value={filters.class_id}
                onChange={(e) => setFilters({...filters, class_id: e.target.value})}
                required
              >
                <option value="">Select Class</option>
                {classes.map(cls => (
                  <option key={cls.id} value={cls.id}>{cls.name}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Date From</label>
              <input 
                type="date" 
                className="form-input"
                value={filters.date_from}
                onChange={(e) => setFilters({...filters, date_from: e.target.value})}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Date To</label>
              <input 
                type="date" 
                className="form-input"
                value={filters.date_to}
                onChange={(e) => setFilters({...filters, date_to: e.target.value})}
              />
            </div>
          </div>
          <div style={{ marginTop: '1rem' }}>
            <button 
              className="btn btn-primary"
              onClick={handleGenerate}
              disabled={loading || !filters.class_id}
            >
              {loading ? 'Generating...' : 'Generate Class Report'}
            </button>
          </div>
        </div>
      </div>

      {report && (
        <div style={{ marginTop: '2rem' }}>
          <div className="card">
            <div className="card-header">
              <h2 className="card-title">Class Information</h2>
            </div>
            <div className="card-body">
              <div className="form-grid form-grid-2">
                <div className="form-group">
                  <label className="form-label">Class Name</label>
                  <div>{report.class_info.name}</div>
                </div>
                <div className="form-group">
                  <label className="form-label">Class Code</label>
                  <div>{report.class_info.code}</div>
                </div>
                <div className="form-group">
                  <label className="form-label">Total Sessions</label>
                  <div>{report.sessions.length}</div>
                </div>
                <div className="form-group">
                  <label className="form-label">Total Students</label>
                  <div>{report.students.length}</div>
                </div>
              </div>
            </div>
          </div>

          <div className="card" style={{ marginTop: '1rem' }}>
            <div className="card-header">
              <h2 className="card-title">Student Attendance</h2>
            </div>
            <div className="card-body">
              <div style={{ overflowX: 'auto' }}>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Student</th>
                      <th>Total Sessions</th>
                      <th>Present</th>
                      <th>Late</th>
                      <th>Absent</th>
                      <th>Excused</th>
                      <th>Attendance Rate</th>
                    </tr>
                  </thead>
                  <tbody>
                    {report.students.map(student => {
                      const total = student.attendance_records.length
                      const present = student.attendance_records.filter(r => r.status === 'present').length
                      const late = student.attendance_records.filter(r => r.status === 'late').length
                      const absent = student.attendance_records.filter(r => r.status === 'absent').length
                      const excused = student.attendance_records.filter(r => r.status === 'excused_absent').length
                      const rate = total > 0 ? ((present + late) / total * 100) : 0

                      return (
                        <tr key={student.student.id}>
                          <td>{student.student.first_name} {student.student.last_name}</td>
                          <td>{total}</td>
                          <td><span className="badge badge-green">{present}</span></td>
                          <td><span className="badge badge-yellow">{late}</span></td>
                          <td><span className="badge badge-red">{absent}</span></td>
                          <td><span className="badge badge-blue">{excused}</span></td>
                          <td>{rate.toFixed(1)}%</td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('success') ? '' : 'toast-error'}`}>
          {toast}
          <button onClick={() => setToast(null)} style={{ marginLeft: '0.5rem', background: 'none', border: 'none', color: 'inherit' }}>×</button>
        </div>
      )}
    </>
  )
}