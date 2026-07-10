import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import DataTable from '../components/DataTable'
import { get_attendance_records, mark_attendance, update_attendance, get_classes, get_students } from '../api-client'
import { ATTENDANCE_STATUS_OPTIONS } from '../types'
import type { Attendance, AttendanceCreate, AttendanceUpdate, AttendanceListParams, Class, Student } from '../types'

export default function AttendancePage() {
  const navigate = useNavigate()
  const [attendance, setAttendance] = useState<Attendance[]>([])
  const [classes, setClasses] = useState<Class[]>([])
  const [students, setStudents] = useState<Student[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState<AttendanceCreate>({
    student_id: '',
    class_id: '',
    date: new Date().toISOString().split('T')[0],
    status: 'PRESENT',
    notes: null
  })
  const [filters, setFilters] = useState<AttendanceListParams>({
    date: new Date().toISOString().split('T')[0]
  })
  const [toast, setToast] = useState<string | null>(null)

  const loadData = async (params: AttendanceListParams = {}) => {
    try {
      setLoading(true)
      const [attendanceData, classesData, studentsData] = await Promise.all([
        get_attendance_records(params),
        get_classes(),
        get_students()
      ])
      setAttendance(attendanceData.items)
      setClasses(classesData.items)
      setStudents(studentsData.items)
      setError('')
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData(filters)
  }, [filters])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    try {
      const created = await mark_attendance(form)
      setAttendance(prev => [created, ...prev])
      setToast('Attendance marked successfully')
      setShowModal(false)
      resetForm()
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleStatusUpdate = async (id: string, status: string) => {
    try {
      const updated = await update_attendance(id, { status: status as any })
      setAttendance(prev => prev.map(a => a.id === updated.id ? updated : a))
      setToast('Attendance updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const resetForm = () => {
    setForm({
      student_id: '',
      class_id: '',
      date: new Date().toISOString().split('T')[0],
      status: 'PRESENT',
      notes: null
    })
  }

  const getStatusBadge = (status: string) => {
    const badges = {
      'PRESENT': 'badge-success',
      'ABSENT': 'badge-error',
      'LATE': 'badge-warning',
      'EXCUSED': 'badge-info',
      'SICK': 'badge-warning'
    }
    return badges[status as keyof typeof badges] || 'badge-gray'
  }

  const columns = [
    { key: 'student_name' as keyof Attendance, header: 'Student' },
    { key: 'class_name' as keyof Attendance, header: 'Class' },
    { key: 'date' as keyof Attendance, header: 'Date' },
    {
      key: 'status' as keyof Attendance,
      header: 'Status',
      render: (status: any, record: Attendance) => (
        <select
          className="form-select"
          value={status}
          onChange={(e) => handleStatusUpdate(record.id, e.target.value)}
          style={{ minWidth: '120px' }}
        >
          {ATTENDANCE_STATUS_OPTIONS.map(opt => (
            <option key={opt} value={opt}>{opt}</option>
          ))}
        </select>
      )
    },
    { key: 'marked_by_name' as keyof Attendance, header: 'Marked By' },
    { key: 'notes' as keyof Attendance, header: 'Notes' }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Attendance</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-primary" onClick={() => navigate('/attendance/bulk')}>
            Bulk Mark
          </button>
          <button className="btn btn-primary" onClick={() => { resetForm(); setShowModal(true); }}>
            Mark Attendance
          </button>
        </div>
      </div>

      <div className="filters">
        <div className="form-group">
          <label className="form-label">Date</label>
          <input
            type="date"
            className="form-input"
            value={filters.date || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, date: e.target.value || undefined }))}
          />
        </div>
        
        <div className="form-group">
          <label className="form-label">Class</label>
          <select
            className="form-select"
            onChange={(e) => setFilters(prev => ({ ...prev, class_id: e.target.value || undefined }))}
          >
            <option value="">All Classes</option>
            {classes.map(cls => (
              <option key={cls.id} value={cls.id}>{cls.name}</option>
            ))}
          </select>
        </div>
        
        <div className="form-group">
          <label className="form-label">Student</label>
          <select
            className="form-select"
            onChange={(e) => setFilters(prev => ({ ...prev, student_id: e.target.value || undefined }))}
          >
            <option value="">All Students</option>
            {students.map(student => (
              <option key={student.id} value={student.id}>
                {student.first_name} {student.last_name}
              </option>
            ))}
          </select>
        </div>
        
        <div className="form-group">
          <label className="form-label">Status</label>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
            {ATTENDANCE_STATUS_OPTIONS.map(status => (
              <label key={status} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <input
                  type="checkbox"
                  checked={(filters.status || []).includes(status)}
                  onChange={(e) => {
                    const currentStatus = filters.status || []
                    const newStatus = e.target.checked
                      ? [...currentStatus, status]
                      : currentStatus.filter(s => s !== status)
                    setFilters(prev => ({ ...prev, status: newStatus.length > 0 ? newStatus : undefined }))
                  }}
                />
                <span className={`badge ${getStatusBadge(status)}`}>{status}</span>
              </label>
            ))}
          </div>
        </div>
      </div>

      <DataTable
        data={attendance}
        columns={columns}
        loading={loading}
        error={error}
        emptyMessage="No attendance records found."
      />

      {showModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Mark Attendance</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Student *</label>
                    <select
                      className="form-select"
                      value={form.student_id}
                      onChange={(e) => setForm({ ...form, student_id: e.target.value })}
                      required
                    >
                      <option value="">Select Student</option>
                      {students.map(student => (
                        <option key={student.id} value={student.id}>
                          {student.first_name} {student.last_name} ({student.grade_level})
                        </option>
                      ))}
                    </select>
                  </div>
                  
                  <div className="form-group">
                    <label className="form-label">Class *</label>
                    <select
                      className="form-select"
                      value={form.class_id}
                      onChange={(e) => setForm({ ...form, class_id: e.target.value })}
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
                      value={form.date}
                      onChange={(e) => setForm({ ...form, date: e.target.value })}
                      required
                    />
                  </div>
                  
                  <div className="form-group">
                    <label className="form-label">Status *</label>
                    <select
                      className="form-select"
                      value={form.status}
                      onChange={(e) => setForm({ ...form, status: e.target.value as any })}
                      required
                    >
                      {ATTENDANCE_STATUS_OPTIONS.map(status => (
                        <option key={status} value={status}>{status}</option>
                      ))}
                    </select>
                  </div>
                  
                  <div className="form-group full-width">
                    <label className="form-label">Notes</label>
                    <textarea
                      className="form-textarea"
                      rows={3}
                      value={form.notes || ''}
                      onChange={(e) => setForm({ ...form, notes: e.target.value || null })}
                    />
                  </div>
                </div>
              </div>
              
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Mark Attendance
                </button>
              </div>
            </form>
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