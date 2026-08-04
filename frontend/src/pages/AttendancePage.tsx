import React, { useState, useEffect } from 'react'
import type { ClassResponse, StudentResponse, AttendanceRequest, AttendanceStatus } from '../types'
import { get_classes, get_students, mark_attendance } from '../api-client'
import { ATTENDANCE_STATUS_OPTIONS } from '../types'

interface StudentAttendance {
  student_id: string;
  status: AttendanceStatus;
}

function AttendancePage() {
  const [classes, setClasses] = useState<ClassResponse[]>([])
  const [students, setStudents] = useState<StudentResponse[]>([])
  const [selectedClassId, setSelectedClassId] = useState('')
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0])
  const [attendanceRecords, setAttendanceRecords] = useState<StudentAttendance[]>([])
  const [notes, setNotes] = useState('')
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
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

  const loadStudents = async (classId: string) => {
    if (!classId) return
    
    try {
      const data = await get_students({ class_id: classId, page_size: 100 })
      setStudents(data.data)
      
      // Initialize attendance records
      const records: StudentAttendance[] = data.data.map(student => ({
        student_id: student.id,
        status: 'present'
      }))
      setAttendanceRecords(records)
    } catch (e) {
      setError((e as Error).message)
    }
  }

  useEffect(() => {
    loadClasses()
  }, [])

  useEffect(() => {
    if (selectedClassId) {
      loadStudents(selectedClassId)
    }
  }, [selectedClassId])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleStatusChange = (studentId: string, status: AttendanceStatus) => {
    setAttendanceRecords(prev =>
      prev.map(record =>
        record.student_id === studentId ? { ...record, status } : record
      )
    )
  }

  const markAllPresent = () => {
    setAttendanceRecords(prev =>
      prev.map(record => ({ ...record, status: 'present' }))
    )
  }

  const markAllAbsent = () => {
    setAttendanceRecords(prev =>
      prev.map(record => ({ ...record, status: 'absent' }))
    )
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!selectedClassId || attendanceRecords.length === 0) {
      setToast('Please select a class and ensure students are loaded')
      return
    }

    try {
      setSubmitting(true)
      
      const request: AttendanceRequest = {
        class_id: selectedClassId,
        date: selectedDate,
        notes: notes || undefined,
        records: attendanceRecords
      }
      
      await mark_attendance(request)
      setToast('Attendance marked successfully')
      
      // Reset form
      setNotes('')
      setAttendanceRecords(prev =>
        prev.map(record => ({ ...record, status: 'present' }))
      )
    } catch (e) {
      setToast((e as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) return <div className="loading"><div className="spinner"></div></div>
  if (error) return <div className="error">Error: {error}</div>

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Mark Attendance</h1>
        <p className="page-subtitle">Record daily attendance for students</p>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="filters">
          <div className="filter-group">
            <label className="form-label">Class *</label>
            <select
              className="form-select"
              value={selectedClassId}
              onChange={(e) => setSelectedClassId(e.target.value)}
              required
            >
              <option value="">Select Class</option>
              {classes.map(cls => (
                <option key={cls.id} value={cls.id}>
                  {cls.name} {cls.section && `- ${cls.section}`}
                </option>
              ))}
            </select>
          </div>
          <div className="filter-group">
            <label className="form-label">Date *</label>
            <input
              type="date"
              className="form-input"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              required
            />
          </div>
          <div className="filter-group">
            <label className="form-label">Quick Actions</label>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button type="button" className="btn btn-secondary btn-sm" onClick={markAllPresent}>
                Mark All Present
              </button>
              <button type="button" className="btn btn-secondary btn-sm" onClick={markAllAbsent}>
                Mark All Absent
              </button>
            </div>
          </div>
        </div>

        {students.length > 0 && (
          <div className="card">
            <div className="card-header">
              <h2 className="card-title">Students ({students.length})</h2>
            </div>
            <div className="card-content">
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea
                  className="form-input"
                  rows={3}
                  placeholder="Optional notes about today's attendance..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>
              
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '16px' }}>
                {students.map(student => {
                  const record = attendanceRecords.find(r => r.student_id === student.id)
                  return (
                    <div key={student.id} className="card" style={{ padding: '16px' }}>
                      <div style={{ marginBottom: '12px' }}>
                        <strong>{student.name}</strong>
                        <div style={{ fontSize: '14px', color: 'var(--gray-600)' }}>
                          Roll: {student.roll_number}
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        {ATTENDANCE_STATUS_OPTIONS.map(status => (
                          <label key={status} style={{ display: 'flex', alignItems: 'center', gap: '4px', cursor: 'pointer' }}>
                            <input
                              type="radio"
                              name={`attendance-${student.id}`}
                              value={status}
                              checked={record?.status === status}
                              onChange={() => handleStatusChange(student.id, status)}
                            />
                            <span className={`badge ${
                              status === 'present' ? 'badge-success' : 
                              status === 'absent' ? 'badge-danger' : 'badge-warning'
                            }`} style={{ fontSize: '12px' }}>
                              {status}
                            </span>
                          </label>
                        ))}
                      </div>
                    </div>
                  )
                })}
              </div>

              <div style={{ marginTop: '24px', textAlign: 'center' }}>
                <button 
                  type="submit" 
                  className="btn btn-primary"
                  disabled={submitting || !selectedClassId || students.length === 0}
                >
                  {submitting ? 'Marking Attendance...' : 'Mark Attendance'}
                </button>
              </div>
            </div>
          </div>
        )}
      </form>

      {toast && (
        <div className={`toast ${toast.includes('Error') ? 'error' : ''}`}>
          {toast}
        </div>
      )}
    </div>
  )
}

export default AttendancePage