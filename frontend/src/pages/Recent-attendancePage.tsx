import React, { useState, useEffect } from 'react'
import type { AttendanceResponse } from '../types'
import { get_recent_attendance } from '../api-client'
import DataTable, { Column } from '../components/DataTable'

function RecentAttendancePage() {
  const [attendance, setAttendance] = useState<AttendanceResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [limit, setLimit] = useState(30)

  const loadAttendance = async () => {
    try {
      setLoading(true)
      const data = await get_recent_attendance(limit)
      setAttendance(data)
      setError(null)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadAttendance()
  }, [limit])

  const columns: Column<AttendanceResponse>[] = [
    { key: 'date', header: 'Date' },
    { key: 'student_name', header: 'Student Name' },
    { key: 'roll_number', header: 'Roll Number' },
    { key: 'class_name', header: 'Class' },
    {
      key: 'status',
      header: 'Status',
      render: (value) => (
        <span className={`badge ${
          value === 'present' ? 'badge-success' : 
          value === 'absent' ? 'badge-danger' : 'badge-warning'
        }`}>
          {String(value)}
        </span>
      )
    },
    { key: 'marked_by_name', header: 'Marked By' }
  ]

  if (loading) return <div className="loading"><div className="spinner"></div></div>
  if (error) return <div className="error">Error: {error}</div>

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Recent Attendance</h1>
        <p className="page-subtitle">View recent attendance records</p>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="form-label">Limit</label>
          <select
            className="form-select"
            value={limit}
            onChange={(e) => setLimit(Number(e.target.value))}
          >
            <option value={10}>10 records</option>
            <option value={30}>30 records</option>
            <option value={50}>50 records</option>
          </select>
        </div>
      </div>

      <DataTable data={attendance} columns={columns} />
    </div>
  )
}

export default RecentAttendancePage