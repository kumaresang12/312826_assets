import { useState, useEffect } from 'react'
import type { AttendanceResponse, AttendanceListParams, SessionResponse, UserResponse } from '../types'
import { get_attendance, get_sessions, get_users } from '../api-client'
import { ATTENDANCE_STATUS_OPTIONS } from '../types'
import DataTable, { type Column } from '../components/DataTable'

export default function AttendancePage() {
  const [attendance, setAttendance] = useState<AttendanceResponse[]>([])
  const [sessions, setSessions] = useState<SessionResponse[]>([])
  const [users, setUsers] = useState<UserResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState<AttendanceListParams>({})
  const [toast, setToast] = useState<string | null>(null)

  const loadAttendance = async (params: AttendanceListParams = {}) => {
    try {
      setLoading(true)
      const response = await get_attendance(params)
      setAttendance(response.data)
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadSessions = async () => {
    try {
      const response = await get_sessions()
      setSessions(response.data)
    } catch (error) {
      console.error('Failed to load sessions:', error)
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
    loadAttendance(filters)
  }, [filters])

  useEffect(() => {
    loadSessions()
    loadUsers()
  }, [])

  const handleStatusFilterChange = (status: string, checked: boolean) => {
    const currentStatus = filters.status || []
    const newStatus = checked 
      ? [...currentStatus, status as any]
      : currentStatus.filter(s => s !== status)
    
    setFilters({
      ...filters,
      status: newStatus.length > 0 ? newStatus : undefined
    })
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

  const getMethodBadgeClass = (method: string) => {
    switch (method) {
      case 'qr': return 'badge-blue'
      case 'gps': return 'badge-teal'
      case 'manual': return 'badge-gray'
      default: return 'badge-gray'
    }
  }

  const columns: Column<AttendanceResponse>[] = [
    { 
      key: 'user_id', 
      header: 'Student',
      render: (value) => {
        const user = users.find(u => u.id === value)
        return user ? `${user.first_name} ${user.last_name}` : 'Unknown'
      }
    },
    { 
      key: 'session_id', 
      header: 'Session',
      render: (value) => {
        const session = sessions.find(s => s.id === value)
        return session ? `${session.session_date} ${session.start_time}` : 'Unknown'
      }
    },
    { 
      key: 'status', 
      header: 'Status',
      render: (value) => <span className={`badge ${getStatusBadgeClass(String(value))}`}>{String(value)}</span>
    },
    { key: 'marked_at', header: 'Marked At', render: (value) => new Date(String(value)).toLocaleString() },
    { 
      key: 'method', 
      header: 'Method',
      render: (value) => <span className={`badge ${getMethodBadgeClass(String(value))}`}>{String(value)}</span>
    },
    { key: 'reason', header: 'Reason', render: (value) => String(value || '-') }
  ]

  return (
    <>
      <div className="page-header">
        <h1 className="page-title">Attendance Records</h1>
      </div>

      <div className="filters">
        <div className="form-group">
          <label className="form-label">Session</label>
          <select 
            className="form-select"
            value={filters.session_id || ''}
            onChange={(e) => setFilters({...filters, session_id: e.target.value || undefined})}
          >
            <option value="">All Sessions</option>
            {sessions.map(session => (
              <option key={session.id} value={session.id}>
                {session.session_date} {session.start_time}
              </option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Student</label>
          <select 
            className="form-select"
            value={filters.user_id || ''}
            onChange={(e) => setFilters({...filters, user_id: e.target.value || undefined})}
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
          <label className="form-label">Status</label>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginTop: '0.25rem' }}>
            {ATTENDANCE_STATUS_OPTIONS.map(status => (
              <label key={status} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.875rem' }}>
                <input 
                  type="checkbox"
                  checked={filters.status?.includes(status) || false}
                  onChange={(e) => handleStatusFilterChange(status, e.target.checked)}
                />
                {status}
              </label>
            ))}
          </div>
        </div>
      </div>

      <DataTable 
        data={attendance} 
        columns={columns} 
        loading={loading}
        emptyMessage="No attendance records found"
      />

      {toast && (
        <div className={`toast ${toast.includes('success') ? '' : 'toast-error'}`}>
          {toast}
          <button onClick={() => setToast(null)} style={{ marginLeft: '0.5rem', background: 'none', border: 'none', color: 'inherit' }}>×</button>
        </div>
      )}
    </>
  )
}