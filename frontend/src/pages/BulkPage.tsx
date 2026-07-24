import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { bulk_mark_attendance, get_students, get_classes } from '../api-client'
import { ATTENDANCE_STATUS_OPTIONS } from '../types'
import type { BulkAttendanceRequest, StudentResponse, ClassResponse, AttendanceStatus } from '../types'

export default function BulkPage() {
  const [students, setStudents] = useState<StudentResponse[]>([])
  const [classes, setClasses] = useState<ClassResponse[]>([])
  const [loading, setLoading] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const [selectedClass, setSelectedClass] = useState('')
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0])
  const [attendanceRecords, setAttendanceRecords] = useState<{ [studentId: string]: { status: AttendanceStatus; notes: string } }>({})
  const navigate = useNavigate()

  useEffect(() => {
    loadClasses()
  }, [])

  useEffect(() => {
    if (selectedClass) {
      loadStudentsForClass()
    }
  }, [selectedClass])

  const loadClasses = async () => {
    try {
      const response = await get_classes()
      setClasses(response.classes)
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const loadStudentsForClass = async () => {
    setLoading(true)
    try {
      const response = await get_students({ class_id: selectedClass })
      setStudents(response.students)
      
      const initialRecords: { [studentId: string]: { status: AttendanceStatus; notes: string } } = {}
      response.students.forEach(student => {
        initialRecords[student.id] = { status: 'present', notes: '' }
      })
      setAttendanceRecords(initialRecords)
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleStatusChange = (studentId: string, status: AttendanceStatus) => {
    setAttendanceRecords(prev => ({
      ...prev,
      [studentId]: { ...prev[studentId], status }
    }))
  }

  const handleNotesChange = (studentId: string, notes: string) => {
    setAttendanceRecords(prev => ({
      ...prev,
      [studentId]: { ...prev[studentId], notes }
    }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedClass || !selectedDate) {
      setToast('Please select class and date')
      return
    }

    const bulkData: BulkAttendanceRequest = {
      class_id: selectedClass,
      date: selectedDate,
      attendance_records: Object.entries(attendanceRecords).map(([student_id, data]) => ({
        student_id,
        status: data.status,
        notes: data.notes || undefined
      }))
    }

    setLoading(true)
    try {
      const response = await bulk_mark_attendance(bulkData)
      setToast(`Bulk attendance completed: ${response.success_count} successful, ${response.error_count} errors`)
      
      if (response.error_count === 0) {
        setTimeout(() => navigate('/attendance'), 2000)
      }
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const getStatusClass = (status: AttendanceStatus) => {
    return `status-pill status-${status}`
  }

  return (
    <div>
      <div className="card-header">
        <h1 className="card-title">Bulk Mark Attendance</h1>
      </div>

      <div className="card">
        <form onSubmit={handleSubmit}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '2rem' }}>
            <div className="form-group">
              <label className="form-label">Class *</label>
              <select
                className="form-select"
                value={selectedClass}
                onChange={(e) => setSelectedClass(e.target.value)}
                required
              >
                <option value="">Select Class</option>
                {classes.map(cls => (
                  <option key={cls.id} value={cls.id}>{cls.name}</option>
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
                required
              />
            </div>
          </div>

          {students.length > 0 && (
            <>
              <div style={{ marginBottom: '1rem' }}>
                <h3>Mark attendance for {students.length} students</h3>
              </div>
              <div style={{ overflowX: 'auto' }}>
                <table className="table">
                  <thead>
                    <tr>
                      <th>Student ID</th>
                      <th>Name</th>
                      <th>Status</th>
                      <th>Notes</th>
                    </tr>
                  </thead>
                  <tbody>
                    {students.map(student => (
                      <tr key={student.id}>
                        <td>{student.student_id}</td>
                        <td>
                          <div className="avatar" style={{ marginRight: '0.5rem', display: 'inline-flex' }}>
                            {student.first_name[0]}{student.last_name[0]}
                          </div>
                          {student.first_name} {student.last_name}
                        </td>
                        <td>
                          <select
                            className="form-select"
                            value={attendanceRecords[student.id]?.status || 'present'}
                            onChange={(e) => handleStatusChange(student.id, e.target.value as AttendanceStatus)}
                            style={{ minWidth: '120px' }}
                          >
                            {ATTENDANCE_STATUS_OPTIONS.map(status => (
                              <option key={status} value={status}>{status}</option>
                            ))}
                          </select>
                        </td>
                        <td>
                          <input
                            type="text"
                            className="form-input"
                            placeholder="Optional notes..."
                            value={attendanceRecords[student.id]?.notes || ''}
                            onChange={(e) => handleNotesChange(student.id, e.target.value)}
                            style={{ minWidth: '200px' }}
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div style={{ marginTop: '2rem', display: 'flex', gap: '1rem' }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => navigate('/attendance')}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={loading}
                >
                  {loading ? 'Marking Attendance...' : 'Mark Attendance for All'}
                </button>
              </div>
            </>
          )}

          {selectedClass && students.length === 0 && !loading && (
            <div className="empty-state">
              <div className="empty-state-title">No students found</div>
              <p>There are no students enrolled in the selected class.</p>
            </div>
          )}
        </form>
      </div>

      {loading && (
        <div className="loading">Loading students...</div>
      )}

      {toast && (
        <div className="toast">
          {toast}
          <button
            style={{ marginLeft: '1rem', background: 'none', border: 'none', color: 'white' }}
            onClick={() => setToast(null)}
          >
            ×
          </button>
        </div>
      )}
    </div>
  )
}