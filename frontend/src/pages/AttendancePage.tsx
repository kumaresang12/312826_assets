import React, { useState, useEffect } from 'react'
import type { ClassResponse, StudentResponse, AttendanceRequest, AttendanceRecord } from '../types'
import { get_classes, get_students, mark_attendance } from '../api-client'

export default function AttendancePage() {
  const [classes, setClasses] = useState<ClassResponse[]>([])
  const [students, setStudents] = useState<StudentResponse[]>([])
  const [selectedClass, setSelectedClass] = useState('')
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0])
  const [attendanceRecords, setAttendanceRecords] = useState<Record<string, AttendanceRecord>>({})
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  const loadClasses = async () => {
    try {
      const data = await get_classes()
      setClasses(data)
    } catch (err) {
      setError((err as Error).message)
    }
  }

  const loadStudents = async () => {
    if (!selectedClass) return
    try {
      setLoading(true)
      const data = await get_students({ class_id: selectedClass, page_size: 100 })
      setStudents(data.items)
      
      // Initialize attendance records
      const records: Record<string, AttendanceRecord> = {}
      data.items.forEach(student => {
        records[student.id] = {
          student_id: student.id,
          status: 'present',
          notes: '',
        }
      })
      setAttendanceRecords(records)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadClasses()
  }, [])

  useEffect(() => {
    loadStudents()
  }, [selectedClass])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const updateAttendance = (studentId: string, field: keyof AttendanceRecord, value: string) => {
    setAttendanceRecords(prev => ({
      ...prev,
      [studentId]: {
        ...prev[studentId],
        [field]: value,
      }
    }))
  }

  const setAllPresent = () => {
    const updated: Record<string, AttendanceRecord> = {}
    students.forEach(student => {
      updated[student.id] = {
        student_id: student.id,
        status: 'present',
        notes: '',
      }
    })
    setAttendanceRecords(updated)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedClass || !selectedDate) {
      setToast('Please select class and date')
      return
    }

    try {
      setSaving(true)
      const request: AttendanceRequest = {
        class_id: selectedClass,
        date: selectedDate,
        records: Object.values(attendanceRecords),
      }
      
      await mark_attendance(request)
      setToast('Attendance marked successfully')
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setSaving(false)
    }
  }

  const markedCount = Object.values(attendanceRecords).filter(r => r.status !== 'present').length

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Mark Attendance</h1>
        <p className="page-subtitle">Record student attendance for classes</p>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Attendance Details</h2>
          </div>
          
          <div className="filters">
            <div className="form-group">
              <label className="form-label">Class *</label>
              <select
                className="form-select"
                value={selectedClass}
                onChange={(e) => setSelectedClass(e.target.value)}
                required
              >
                <option value="">Select a class</option>
                {classes.map(cls => (
                  <option key={cls.id} value={cls.id}>
                    {cls.name} ({cls.grade}-{cls.section}) - {cls.student_count} students
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Date *</label>
              <input
                type="date"
                className="form-input"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                max={new Date().toISOString().split('T')[0]}
                required
              />
            </div>
            {students.length > 0 && (
              <button
                type="button"
                className="button button-secondary"
                onClick={setAllPresent}
                style={{ alignSelf: 'flex-end' }}
              >
                Mark All Present
              </button>
            )}
          </div>
        </div>

        {loading && (
          <div className="loading">
            <div className="spinner"></div>
          </div>
        )}

        {students.length > 0 && (
          <div className="card">
            <div className="card-header">
              <h2 className="card-title">
                Student Attendance ({markedCount}/{students.length} marked)
              </h2>
            </div>
            
            <div className="attendance-grid">
              {students.map(student => (
                <div key={student.id} className="student-attendance-card">
                  <div className="student-info">
                    <div className="student-name">{student.name}</div>
                    <div className="student-roll">Roll: {student.roll_number}</div>
                  </div>
                  
                  <div className="status-options">
                    <div className="status-radio">
                      <input
                        type="radio"
                        id={`${student.id}-present`}
                        name={`status-${student.id}`}
                        value="present"
                        checked={attendanceRecords[student.id]?.status === 'present'}
                        onChange={(e) => updateAttendance(student.id, 'status', e.target.value)}
                      />
                      <label htmlFor={`${student.id}-present`}>Present</label>
                    </div>
                    <div className="status-radio">
                      <input
                        type="radio"
                        id={`${student.id}-absent`}
                        name={`status-${student.id}`}
                        value="absent"
                        checked={attendanceRecords[student.id]?.status === 'absent'}
                        onChange={(e) => updateAttendance(student.id, 'status', e.target.value)}
                      />
                      <label htmlFor={`${student.id}-absent`}>Absent</label>
                    </div>
                    <div className="status-radio">
                      <input
                        type="radio"
                        id={`${student.id}-leave`}
                        name={`status-${student.id}`}
                        value="leave"
                        checked={attendanceRecords[student.id]?.status === 'leave'}
                        onChange={(e) => updateAttendance(student.id, 'status', e.target.value)}
                      />
                      <label htmlFor={`${student.id}-leave`}>Leave</label>
                    </div>
                  </div>
                  
                  <div className="form-group">
                    <textarea
                      className="form-textarea"
                      placeholder="Notes (optional)"
                      value={attendanceRecords[student.id]?.notes || ''}
                      onChange={(e) => updateAttendance(student.id, 'notes', e.target.value)}
                      rows={2}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1.5rem', gap: '1rem' }}>
              <button
                type="button"
                className="button button-secondary"
                onClick={() => {
                  setSelectedClass('')
                  setStudents([])
                  setAttendanceRecords({})
                }}
              >
                Reset
              </button>
              <button
                type="submit"
                className="button button-primary"
                disabled={saving || students.length === 0}
              >
                {saving ? 'Saving Attendance...' : 'Save Attendance'}
              </button>
            </div>
          </div>
        )}

        {selectedClass && students.length === 0 && !loading && (
          <div className="empty-state">
            <h3>No students found</h3>
            <p>No students are registered for the selected class</p>
          </div>
        )}
      </form>

      {toast && (
        <div className={`toast ${toast.includes('Error') ? 'toast-error' : 'toast-success'}`}>
          {toast}
        </div>
      )}
    </div>
  )
}