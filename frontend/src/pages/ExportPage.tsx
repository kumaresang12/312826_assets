import { useState, useEffect } from 'react'
import type { ClassResponse, UserResponse } from '../types'
import { export_attendance_report, get_classes, get_users } from '../api-client'
import { FORMAT_OPTIONS, REPORT_TYPE_OPTIONS } from '../types'

export default function ExportPage() {
  const [classes, setClasses] = useState<ClassResponse[]>([])
  const [users, setUsers] = useState<UserResponse[]>([])
  const [loading, setLoading] = useState(false)
  const [filters, setFilters] = useState({
    format: 'pdf' as 'pdf' | 'csv',
    report_type: 'summary' as 'summary' | 'class',
    class_id: '',
    user_id: '',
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

  const loadUsers = async () => {
    try {
      const response = await get_users({ role: 'student' })
      setUsers(response.data)
    } catch (error) {
      console.error('Failed to load users:', error)
    }
  }

  useEffect(() => {
    loadClasses()
    loadUsers()
  }, [])

  const handleExport = async () => {
    try {
      setLoading(true)
      const params = {
        format: filters.format,
        report_type: filters.report_type,
        ...(filters.class_id && { class_id: filters.class_id }),
        ...(filters.user_id && { user_id: filters.user_id }),
        ...(filters.date_from && { date_from: filters.date_from }),
        ...(filters.date_to && { date_to: filters.date_to })
      }
      const response = await export_attendance_report(params)
      
      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `attendance-report.${filters.format}`
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)
      
      setToast('Report exported successfully')
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <div className="page-header">
        <h1 className="page-title">Export Attendance Report</h1>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Export Settings</h2>
        </div>
        <div className="card-body">
          <div className="form-grid form-grid-2">
            <div className="form-group">
              <label className="form-label">Format *</label>
              <select 
                className="form-select"
                value={filters.format}
                onChange={(e) => setFilters({...filters, format: e.target.value as any})}
                required
              >
                {FORMAT_OPTIONS.map(format => (
                  <option key={format} value={format}>{format.toUpperCase()}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Report Type *</label>
              <select 
                className="form-select"
                value={filters.report_type}
                onChange={(e) => setFilters({...filters, report_type: e.target.value as any})}
                required
              >
                {REPORT_TYPE_OPTIONS.map(type => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
            </div>
            {filters.report_type === 'class' && (
              <div className="form-group">
                <label className="form-label">Class</label>
                <select 
                  className="form-select"
                  value={filters.class_id}
                  onChange={(e) => setFilters({...filters, class_id: e.target.value})}
                >
                  <option value="">Select Class</option>
                  {classes.map(cls => (
                    <option key={cls.id} value={cls.id}>{cls.name}</option>
                  ))}
                </select>
              </div>
            )}
            <div className="form-group">
              <label className="form-label">Student</label>
              <select 
                className="form-select"
                value={filters.user_id}
                onChange={(e) => setFilters({...filters, user_id: e.target.value})}
              >
                <option value="">All Students</option>
                {users.map(user => (
                  <option key={user.id} value={user.id}>
                    {user.first_name} {user.last_name}
                  </option>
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
          <div style={{ marginTop: '1rem', display: 'flex', gap: '1rem' }}>
            <button 
              className="btn btn-primary"
              onClick={handleExport}
              disabled={loading}
            >
              {loading ? 'Exporting...' : 'Export Report'}
            </button>
          </div>
        </div>
      </div>

      {toast && (
        <div className={`toast ${toast.includes('success') ? '' : 'toast-error'}`}>
          {toast}
          <button onClick={() => setToast(null)} style={{ marginLeft: '0.5rem', background: 'none', border: 'none', color: 'inherit' }}>×</button>
        </div>
      )}
    </>
  )
}