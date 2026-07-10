import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { AttendanceSummary, AttendanceSummaryParams, Department, User, AttendanceRecordListParams } from '../types'
import { get_attendance_summary, get_departments, get_users, get_attendance_records } from '../api-client'

export default function AttendanceSummaryPage() {
  const navigate = useNavigate()
  const [summary, setSummary] = useState<AttendanceSummary | null>(null)
  const [departments, setDepartments] = useState<Department[]>([])
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState<string | null>(null)
  const [pendingCount, setPendingCount] = useState(0)
  const [totalTeachers, setTotalTeachers] = useState(0)
  const [filters, setFilters] = useState<AttendanceSummaryParams>({
    date_from: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    date_to: new Date().toISOString().split('T')[0]
  })

  useEffect(() => {
    loadSummaryData()
    loadDepartments()
    loadUsers()
    loadPendingApprovals()
  }, [filters])

  const loadSummaryData = async () => {
    try {
      setLoading(true)
      const data = await get_attendance_summary(filters)
      setSummary(data)
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadDepartments = async () => {
    try {
      const data = await get_departments()
      setDepartments(data)
    } catch (error) {
      console.error('Failed to load departments:', error)
    }
  }

  const loadUsers = async () => {
    try {
      const response = await get_users()
      setUsers(response.data)
      setTotalTeachers(response.total)
    } catch (error) {
      console.error('Failed to load users:', error)
    }
  }

  const loadPendingApprovals = async () => {
    try {
      const params: AttendanceRecordListParams = {
        approval_status: 'pending',
        page_size: 1
      }
      const response = await get_attendance_records(params)
      setPendingCount(response.total)
    } catch (error) {
      console.error('Failed to load pending count:', error)
    }
  }

  const handleExportCSV = () => {
    if (!summary) return
    
    let csv = 'Department,Total Teachers,Attendance Rate\n'
    summary.by_department.forEach(dept => {
      csv += `${dept.department_name},${dept.total_teachers},${dept.attendance_rate}%\n`
    })
    
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `attendance-summary-${filters.date_from}-${filters.date_to}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <p className="page-subtitle">Attendance overview and key metrics</p>
      </div>

      <div className="filters" style={{ marginBottom: '2rem' }}>
        <div className="filter-group">
          <label className="filter-label">Date From</label>
          <input 
            type="date"
            className="form-input"
            value={filters.date_from}
            onChange={(e) => setFilters({ ...filters, date_from: e.target.value })}
          />
        </div>

        <div className="filter-group">
          <label className="filter-label">Date To</label>
          <input 
            type="date"
            className="form-input"
            value={filters.date_to}
            onChange={(e) => setFilters({ ...filters, date_to: e.target.value })}
          />
        </div>

        <div className="filter-group">
          <label className="filter-label">Department</label>
          <select 
            className="form-select"
            value={filters.department_id || ''}
            onChange={(e) => setFilters({ ...filters, department_id: e.target.value || undefined })}
          >
            <option value="">All Departments</option>
            {departments.map(dept => (
              <option key={dept.id} value={dept.id}>{dept.name}</option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label className="filter-label">Teacher</label>
          <select 
            className="form-select"
            value={filters.user_id || ''}
            onChange={(e) => setFilters({ ...filters, user_id: e.target.value || undefined })}
          >
            <option value="">All Teachers</option>
            {users.map(user => (
              <option key={user.id} value={user.id}>
                {user.full_name || `${user.first_name} ${user.last_name}`}
              </option>
            ))}
          </select>
        </div>

        <button className="btn btn-secondary" onClick={loadSummaryData}>
          Refresh
        </button>
      </div>

      <div className="stats-grid">
        <div 
          className="stat-card"
          onClick={() => navigate('/attendance', { state: { filters: { date_from: filters.date_from, date_to: filters.date_to } } })}
        >
          <div className="stat-label">Overall Attendance Rate</div>
          <div className="stat-value">{summary ? `${summary.attendance_rate.toFixed(1)}%` : '...'}</div>
        </div>

        <div 
          className="stat-card"
          onClick={() => navigate('/attendance?approval_status=pending')}
        >
          <div className="stat-label">Pending Approvals</div>
          <div className="stat-value">{pendingCount}</div>
        </div>

        <div 
          className="stat-card"
          onClick={() => navigate('/departments')}
        >
          <div className="stat-label">Total Departments</div>
          <div className="stat-value">{departments.length}</div>
        </div>

        <div 
          className="stat-card"
          onClick={() => navigate('/users')}
        >
          <div className="stat-label">Total Teachers</div>
          <div className="stat-value">{totalTeachers}</div>
        </div>
      </div>

      {summary && (
        <>
          <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))' }}>
            <div className="stat-card">
              <div className="stat-label">Present Days</div>
              <div className="stat-value" style={{ color: 'var(--success)' }}>{summary.present_days}</div>
            </div>

            <div className="stat-card">
              <div className="stat-label">Absent Days</div>
              <div className="stat-value" style={{ color: 'var(--danger)' }}>{summary.absent_days}</div>
            </div>

            <div className="stat-card">
              <div className="stat-label">Late Days</div>
              <div className="stat-value" style={{ color: 'var(--warning)' }}>{summary.late_days}</div>
            </div>

            <div className="stat-card">
              <div className="stat-label">Half Days</div>
              <div className="stat-value" style={{ color: 'var(--info)' }}>{summary.half_days}</div>
            </div>

            <div className="stat-card">
              <div className="stat-label">Sick Leave</div>
              <div className="stat-value" style={{ color: 'var(--secondary)' }}>{summary.sick_leave_days}</div>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h2 className="card-title">Department Attendance Breakdown</h2>
              <button className="btn btn-secondary" onClick={handleExportCSV}>
                Export CSV
              </button>
            </div>
            <div className="card-body">
              {loading ? (
                <div className="loading">Loading department data...</div>
              ) : summary.by_department.length > 0 ? (
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Department</th>
                      <th>Total Teachers</th>
                      <th>Attendance Rate</th>
                    </tr>
                  </thead>
                  <tbody>
                    {summary.by_department.map((dept, index) => (
                      <tr key={index}>
                        <td>{dept.department_name}</td>
                        <td>{dept.total_teachers}</td>
                        <td>
                          <span 
                            className={`badge ${dept.attendance_rate >= 90 ? 'badge-present' : dept.attendance_rate >= 75 ? 'badge-late' : 'badge-absent'}`}
                          >
                            {dept.attendance_rate.toFixed(1)}%
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <div className="empty-state">
                  <h3>No department data available</h3>
                  <p>Try adjusting your date range or filters</p>
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {toast && (
        <div className={`toast ${toast.includes('success') ? 'success' : 'error'}`}>
          {toast}
          <button 
            style={{ marginLeft: '1rem', background: 'none', border: 'none', fontSize: '1.2rem' }}
            onClick={() => setToast(null)}
          >
            ×
          </button>
        </div>
      )}
    </div>
  )
}