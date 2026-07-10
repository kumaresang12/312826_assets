import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { bulk_mark_attendance, get_classes, get_students } from '../api-client'
import { ATTENDANCE_STATUS_OPTIONS } from '../types'
import type { AttendanceCreate, Class, Student } from '../types'

export default function BulkPage() {
  const navigate = useNavigate()
  const [classes, setClasses] = useState<Class[]>([])
  const [students, setStudents] = useState<Student[]>([])
  const [selectedClass, setSelectedClass] = useState('')
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0])
  const [attendanceRecords, setAttendanceRecords] = useState<Map<string, AttendanceCreate>>(new Map())
  const [loading, setLoading] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

  useEffect(() => {
    const loadData = async () => {
      try {
        const [classesData, studentsData] = await Promise.all([
          get_classes(),
          get_students()
        ])
        setClasses(classesData.items)
        setStudents(studentsData.items)
      } catch (err) {
        setToast((err as Error).message)
      }
    }
    
    loadData()
  }, [])

  const filteredStudents = selectedClass
    ? students.filter(s => s.status === 'ACTIVE')
    : []

  const handleStatusChange = (studentId: string, status: string) => {
    if (!selectedClass || !selectedDate) return
    
    const record: AttendanceCreate = {
      student_id: studentId,
      class_id: selectedClass,
      date: selectedDate,
      status: status as any,
      notes: null
    }
    
    const newRecords = new Map(attendanceRecords)
    newRecords.set(studentId, record)
    setAttendanceRecords(newRecords)
  }

  const handleBulkSubmit = async () => {
    if (attendanceRecords.size === 0) {
      setToast('No attendance records to submit')
      return
    }
    
    setLoading(true)
    
    try {
      const records = Array.from(attendanceRecords.values())
      const response = await bulk_mark_attendance({ records })
      setToast(`Successfully marked attendance for ${response.created} students`)
      
      setTimeout(() => {
        navigate('/attendance')
      }, 2000)
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const markAllPresent = () => {
    const newRecords = new Map<string, AttendanceCreate>()
    
    filteredStudents.forEach(student => {
      newRecords.set(student.id, {
        student_id: student.id,
        class_id: selectedClass,
        date: selectedDate,
        status: 'PRESENT',
        notes: null
      })
    })
    
    setAttendanceRecords(newRecords)
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Bulk Mark Attendance</h1>
        <button className="btn btn-secondary" onClick={() => navigate('/attendance')}>
          Back to Attendance
        </button>
      </div>

      <div className="card">
        <div className="card-header">Select Class and Date</div>
        <div className="card-body">
          <div className="form-grid">
            <div className="form-group">
              <label className="form-label">Class *</label>
              <select
                className="form-select"
                value={selectedClass}
                onChange={(e) => {
                  setSelectedClass(e.target.value)
                  setAttendanceRecords(new Map())
                }}
                required
              >
                <option value="">Select Class</option>
                {classes.map(cls => (
                  <option key={cls.id} value={cls.id}>{cls.name} - {cls.grade_level}</option>
                ))}
              </select>
            </div>
            
            <div className="form-group">
              <label className="form-label">Date *</label>
              <input
                type="date"
                className="form-input"
                value={selectedDate}
                onChange={(e) => {
                  setSelectedDate(e.target.value)
                  setAttendanceRecords(new Map())
                }}
                required
              />
            </div>
          </div>
        </div>
      </div>

      {selectedClass && selectedDate && (
        <div className="card">
          <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span>Student Attendance ({filteredStudents.length} students)</span>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button className="btn btn-sm btn-secondary" onClick={markAllPresent}>
                Mark All Present
              </button>
              <button
                className="btn btn-sm btn-primary"
                onClick={handleBulkSubmit}
                disabled={loading || attendanceRecords.size === 0}
              >
                {loading ? 'Submitting...' : `Submit ${attendanceRecords.size} Records`}
              </button>
            </div>
          </div>
          <div className="card-body">
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>Student</th>
                    <th>Enrollment #</th>
                    <th>Grade</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredStudents.map(student => (
                    <tr key={student.id}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          {student.photo_url ? (
                            <img src={student.photo_url} alt={`${student.first_name} ${student.last_name}`} className="avatar" />
                          ) : (
                            <div className="avatar">
                              {student.first_name.charAt(0)}{student.last_name.charAt(0)}
                            </div>
                          )}
                          <span>{student.first_name} {student.last_name}</span>
                        </div>
                      </td>
                      <td>{student.enrollment_number}</td>
                      <td>{student.grade_level}</td>
                      <td>
                        <select
                          className="form-select"
                          value={attendanceRecords.get(student.id)?.status || ''}
                          onChange={(e) => handleStatusChange(student.id, e.target.value)}
                        >
                          <option value="">Select Status</option>
                          {ATTENDANCE_STATUS_OPTIONS.map(status => (
                            <option key={status} value={status}>{status}</option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">
          {toast}
          <button className="modal-close" onClick={() => setToast(null)}>&times;</button>
        </div>
      )}
    </div>
  )
}