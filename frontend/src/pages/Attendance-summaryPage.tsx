import { useState, useEffect } from 'react'
import type { AttendanceSummaryResponse, UserResponse, ClassResponse, DepartmentResponse } from '../types'
import { get_attendance_summary_report, get_users, get_classes, get_departments } from '../api-client'

export default function AttendanceSummaryPage() {
  const [summary, setSummary] = useState<AttendanceSummaryResponse | null>(null)
  const [users, setUsers] = useState<UserResponse[]>([])
  const [classes, setClasses] = useState<ClassResponse[]>([])
  const [departments, setDepartments] = useState<DepartmentResponse[]>([])
  const [loading, setLoading] = useState(false)
  const [filters, setFilters] = useState({
    user_id: '',
    class_id: '',
    department_id: '',
    date_from: '',
    date_to: ''
  })
  const [toast, setToast] = useState<string | null>(null)

  const loadUsers = async () => {
    try {
      const response = await get_users({ role: 'student' })
      setUsers(response.data)
    } catch (error) {
      console.error('Failed to load users:', error)
    }
  }

  const loadClasses = async () => {
    try {
      const response = await get_classes()
      setClasses(response.data)
    } catch (error) {
      console.error('Failed to load classes:', error)
    }
  }

  const loadDepartments = async () => {
    try {
      const response = await get_departments()
      setDepartments(response.data)
    } catch (error) {
      console.error('Failed to load departments:', error)
    }
  }

  useEffect(() => {
    loadUsers()
    loadClasses()
    loadDepartments()
  }, [])

  const handleGenerate = async () => {
    try {
      setLoading(true)
      const params = Object.fromEntries(
        Object.entries(filters).filter(([_, value]) => value !== '')
      )
      const response = await get_attendance_summary_report(params)
      setSummary(response)
      setToast('Report generated successfully')
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <div className="page-header">
        <h1 className="page-title">Attendance Summary Report</h1>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Report Filters</h2>
        </div>
        <div className="card-body">
          <div className="form-grid form-grid-2">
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
              <label className="form-label">Class</label>
              <select 
                className="form-select"
                value={filters.class_id}
                onChange={(e) => setFilters({...filters, class_id: e.target.value})}
              >
                <option value="">All Classes</option>
                {classes.map(cls => (
                  <option key={cls.id} value={cls.id}>{cls.name}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Department</label>
              <select 
                className="form-select"
                value={filters.department_id}
                onChange={(e) => setFilters({...filters, department_id: e.target.value})}
              >
                <option value="">All Departments</option>
                {departments.map(dept => (
                  <option key={dept.id} value={dept.id}>{dept.name}</option>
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
              disabled={loading}
            >
              {loading ? 'Generating...' : 'Generate Summary'}
            </button>
          </div>
        </div>
      </div>

      {summary && (
        <div className="card" style={{ marginTop: '2rem' }}>
          <div className="card-header">
            <h2 className="card-title">Summary Results</h2>
          </div>
          <div className="card-body">
            <div className="form-grid form-grid-2">
              <div className="form-group">
                <label className="form-label">Total Sessions</label>
                <div style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>
                  {summary.summary.total_sessions}
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Present Count</label>
                <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: 'var(--success)' }}>
                  {summary.summary.present_count}
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Late Count</label>
                <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: 'var(--warning)' }}>
                  {summary.summary.late_count}
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Absent Count</label>
                <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: 'var(--error)' }}>
                  {summary.summary.absent_count}
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Excused Count</label>
                <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: 'var(--primary)' }}>
                  {summary.summary.excused_count}
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Attendance Rate</label>
                <div style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>
                  {summary.summary.attendance_rate.toFixed(1)}%
                </div>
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