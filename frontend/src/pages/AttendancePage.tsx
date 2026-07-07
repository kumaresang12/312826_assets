import React, { useState, useEffect } from 'react'
import { get_students, get_attendance, mark_attendance, update_attendance } from '../api-client'
import type { StudentResponse, AttendanceResponse, AttendanceRequest, MarkAttendanceRequest, AttendanceStatus } from '../types'
import { ATTENDANCE_STATUS_OPTIONS } from '../types'

interface StudentAttendance {
  student: StudentResponse;
  attendance?: AttendanceResponse;
  status: AttendanceStatus;
  notes: string;
}

export default function AttendancePage() {
  const [students, setStudents] = useState<StudentResponse[]>([])
  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceResponse[]>([])
  const [studentAttendance, setStudentAttendance] = useState<StudentAttendance[]>([])
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0])
  const [selectedClass, setSelectedClass] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    loadData()
  }, [selectedDate, selectedClass])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const loadData = async () => {
    try {
      setLoading(true)
      const [studentsResponse, attendanceResponse] = await Promise.all([
        get_students({ class_section: selectedClass || undefined, is_active: true }),
        get_attendance({ date: selectedDate, class_section: selectedClass || undefined })
      ])
      
      setStudents(studentsResponse.data)
      setAttendanceRecords(attendanceResponse)
      
      const combined = studentsResponse.data.map(student => {
        const existing = attendanceResponse.find(a => a.student_id === student.id)
        return {
          student,
          attendance: existing,
          status: existing?.status || 'present' as AttendanceStatus,
          notes: existing?.notes || ''
        }
      })
      
      setStudentAttendance(combined)
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const updateStudentStatus = (studentId: string, status: AttendanceStatus) => {
    setStudentAttendance(prev => 
      prev.map(sa => 
        sa.student.id === studentId ? { ...sa, status } : sa
      )
    )
    
    debounceSave(studentId, { status })
  }

  const updateStudentNotes = (studentId: string, notes: string) => {
    setStudentAttendance(prev => 
      prev.map(sa => 
        sa.student.id === studentId ? { ...sa, notes } : sa
      )
    )
    
    debounceSave(studentId, { notes })
  }

  const debounceSave = (studentId: string, updates: Partial<{ status: AttendanceStatus; notes: string }>) => {
    if (debounceTimer) {
      clearTimeout(debounceTimer)
    }
    
    const timer = setTimeout(() => {
      saveAttendance(studentId, updates)
    }, 500)
    
    setDebounceTimer(timer)
  }

  const saveAttendance = async (studentId: string, updates: Partial<{ status: AttendanceStatus; notes: string }>) => {
    const studentAtt = studentAttendance.find(sa => sa.student.id === studentId)
    if (!studentAtt) return
    
    setSaving(studentId)
    
    try {
      if (studentAtt.attendance) {
        const data: AttendanceRequest = {
          student_id: studentId,
          status: updates.status || studentAtt.status,
          notes: updates.notes !== undefined ? updates.notes : studentAtt.notes
        }
        
        await update_attendance(studentAtt.attendance.id, data)
      } else {
        const data: MarkAttendanceRequest = {
          attendance_date: selectedDate,
          records: [{
            student_id: studentId,
            status: updates.status || studentAtt.status,
            notes: updates.notes !== undefined ? updates.notes : studentAtt.notes
          }]
        }
        
        await mark_attendance(data)
      }
      
      await loadData()
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setSaving(null)
    }
  }

  const markAllStatus = async (status: AttendanceStatus) => {
    const records = studentAttendance.map(sa => ({
      student_id: sa.student.id,
      status,
      notes: sa.notes
    }))

    try {
      setSaving('bulk')
      await mark_attendance({
        attendance_date: selectedDate,
        records
      })
      
      setToast(`All students marked as ${status}`)
      await loadData()
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setSaving(null)
    }
  }

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
      </div>
    )
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Attendance</h1>
        <p className="page-subtitle">Mark daily attendance</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Mark Attendance - {selectedDate}</h2>
          <div style={{ display: 'flex', gap: '1rem' }}>
            <button 
              className="btn btn-success btn-sm"
              onClick={() => markAllStatus('present')}
              disabled={saving === 'bulk'}
            >
              Mark All Present
            </button>
            <button 
              className="btn btn-danger btn-sm"
              onClick={() => markAllStatus('absent')}
              disabled={saving === 'bulk'}
            >
              Mark All Absent
            </button>
          </div>
        </div>
        
        <div className="card-content">
          <div className="filters">
            <div className="input-group">
              <label className="label">Date</label>
              <input 
                type="date"
                className="input"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
              />
            </div>
            
            <div className="input-group">
              <label className="label">Class</label>
              <select 
                className="select"
                value={selectedClass}
                onChange={(e) => setSelectedClass(e.target.value)}
              >
                <option value="">All Classes</option>
                <option value="1A">1A</option>
                <option value="1B">1B</option>
                <option value="2A">2A</option>
                <option value="2B">2B</option>
              </select>
            </div>
          </div>

          <div className="attendance-grid">
            {studentAttendance.map(sa => (
              <div key={sa.student.id} className="student-row">
                <div className="student-info">
                  <h4>{sa.student.name}</h4>
                  <p>{sa.student.student_id} • {sa.student.class_section}</p>
                </div>
                
                <div className="status-buttons">
                  {ATTENDANCE_STATUS_OPTIONS.map(status => (
                    <button
                      key={status}
                      className={`status-btn ${sa.status === status ? 'active' : ''}`}
                      onClick={() => updateStudentStatus(sa.student.id, status)}
                      disabled={saving === sa.student.id}
                    >
                      {status.charAt(0).toUpperCase() + status.slice(1)}
                    </button>
                  ))}
                </div>
                
                <div>
                  <textarea
                    className="notes-input"
                    placeholder="Notes (optional)"
                    value={sa.notes}
                    onChange={(e) => updateStudentNotes(sa.student.id, e.target.value)}
                    disabled={saving === sa.student.id}
                  />
                  {saving === sa.student.id && (
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
                      Saving...
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>

          {studentAttendance.length === 0 && (
            <div className="empty-state">
              <p>No students found for the selected criteria</p>
            </div>
          )}
        </div>
      </div>

      {toast && (
        <div className="toast">
          {toast}
        </div>
      )}
    </div>
  )
}