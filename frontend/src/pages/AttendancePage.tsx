import React, { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { get_attendance_records, mark_attendance, update_attendance, get_students, get_classes } from '../api-client'
import { ATTENDANCE_STATUS_OPTIONS } from '../types'
import type { AttendanceResponse, AttendanceCreateRequest, AttendanceListParams, AttendanceStatus, StudentResponse, ClassResponse } from '../types'

export default function AttendancePage() {
  const [attendance, setAttendance] = useState<AttendanceResponse[]>([])
  const [students, setStudents] = useState<StudentResponse[]>([])
  const [classes, setClasses] = useState<ClassResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [filters, setFilters] = useState<AttendanceListParams>({})
  const [editingStatus, setEditingStatus] = useState<string | null>(null)
  const [createForm, setCreateForm] = useState<AttendanceCreateRequest>({
    student_id: '',
    class_id: '',
    date: new Date().toISOString().split('T')[0],
    status: 'present',
    notes: ''
  })

  useEffect(() => {
    loadData()
    loadStudents()
    loadClasses()
  }, [filters])

  const loadData = async () => {
    setLoading(true)
    try {
      const response = await get_attendance_records(filters)
      setAttendance(response.attendance)
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadStudents = async () => {
    try {
      const response = await get_students()
      setStudents(response.students)
    } catch (error) {
      console.error('Failed to load students:', error)
    }
  }

  const loadClasses = async () => {
    try {
      const response = await get_classes()
      setClasses(response.classes)
    } catch (error) {
      console.error('Failed to load classes:', error)
    }
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newAttendance = await mark_attendance(createForm)
      setAttendance([...attendance, newAttendance])
      setShowCreateModal(false)
      setCreateForm({
        student_id: '',
        class_id: '',
        date: new Date().toISOString().split('T')[0],
        status: 'present',
        notes: ''
      })
      setToast('Attendance marked successfully')
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const handleStatusUpdate = async (id: string, status: AttendanceStatus) => {
    setEditingStatus(id)
    try {
      const updated = await update_attendance(id, { status })
      setAttendance(attendance.map(a => a.id === id ? updated : a))
      setToast('Status updated successfully')
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setEditingStatus(null)
    }
  }

  const getStatusClass = (status: AttendanceStatus) => {
    return `status-pill status-${status}`
  }

  const columns: Column<AttendanceResponse>[] = [
    { key: 'date', header: 'Date' },
    { key: 'student_name', header: 'Student' },
    { key: 'class_name', header: 'Class' },
    {
      key: 'status',
      header: 'Status',
      render: (value, row) => (
        <div style={{ position: 'relative' }}>
          <span
            className={getStatusClass(value as AttendanceStatus)}
            onClick={() => setEditingStatus(editingStatus === row.id ? null : row.id)}
          >
            {value}
          </span>
          {editingStatus === row.id && (
            <div style={{
              position: 'absolute',
              top: '100%',
              left: 0,
              background: 'white',
              border: '1px solid var(--gray-300)',
              borderRadius: 'var(--border-radius)',
              boxShadow: 'var(--shadow)',
              zIndex: 10,
              minWidth: '120px'
            }}>
              {ATTENDANCE_STATUS_OPTIONS.map(status => (
                <button
                  key={status}
                  className="btn btn-sm"
                  style={{
                    display: 'block',
                    width: '100%',
                    textAlign: 'left',
                    border: 'none',
                    background: 'none',
                    padding: '0.5rem'
                  }}
                  onClick={() => handleStatusUpdate(row.id, status)}
                >
                  {status}
                </button>
              ))}
            </div>
          )}
        </div>
      )
    },
    { key: 'notes', header: 'Notes' },
    { key: 'marked_by', header: 'Marked By' }
  ]

  if (loading) {
    return <div className="loading">Loading attendance records...</div>
  }

  return (
    <div>
      <div className="card-header">
        <h1 className="card-title">Attendance</h1>
        <button
          className="btn btn-primary"
          onClick={() => setShowCreateModal(true)}
        >
          + Mark Attendance
        </button>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="form-label">Student</label>
          <select
            className="form-select"
            value={filters.student_id || ''}
            onChange={(e) => setFilters({ ...filters, student_id: e.target.value || undefined })}
          >
            <option value="">All Students</option>
            {students.map(student => (
              <option key={student.id} value={student.id}>
                {student.first_name} {student.last_name}
              </option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="form-label">Class</label>
          <select
            className="form-select"
            value={filters.class_id || ''}
            onChange={(e) => setFilters({ ...filters, class_id: e.target.value || undefined })}
          >
            <option value="">All Classes</option>
            {classes.map(cls => (
              <option key={cls.id} value={cls.id}>{cls.name}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="form-label">Date From</label>
          <input
            type="date"
            className="form-input"
            value={filters.date_from || ''}
            onChange={(e) => setFilters({ ...filters, date_from: e.target.value || undefined })}
          />
        </div>
        <div className="filter-group">
          <label className="form-label">Date To</label>
          <input
            type="date"
            className="form-input"
            value={filters.date_to || ''}
            onChange={(e) => setFilters({ ...filters, date_to: e.target.value || undefined })}
          />
        </div>
        <div className="filter-group">
          <label className="form-label">Status</label>
          <select
            className="form-select"
            value={filters.status || ''}
            onChange={(e) => setFilters({ ...filters, status: e.target.value as AttendanceStatus || undefined })}
          >
            <option value="">All Status</option>
            {ATTENDANCE_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="card">
        <DataTable data={attendance} columns={columns} />
      </div>

      {showCreateModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Mark Attendance</h2>
              <button
                className="modal-close"
                onClick={() => setShowCreateModal(false)}
              >
                ×
              </button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="form-group">
                <label className="form-label">Student *</label>
                <select
                  className="form-select"
                  value={createForm.student_id}
                  onChange={(e) => setCreateForm({ ...createForm, student_id: e.target.value })}
                  required
                >
                  <option value="">Select Student</option>
                  {students.map(student => (
                    <option key={student.id} value={student.id}>
                      {student.first_name} {student.last_name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Class *</label>
                <select
                  className="form-select"
                  value={createForm.class_id}
                  onChange={(e) => setCreateForm({ ...createForm, class_id: e.target.value })}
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
                  value={createForm.date}
                  onChange={(e) => setCreateForm({ ...createForm, date: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Status *</label>
                <div style={{ display: 'flex', gap: '1rem', marginTop: '0.5rem' }}>
                  {ATTENDANCE_STATUS_OPTIONS.map(status => (
                    <label key={status} style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                      <input
                        type="radio"
                        name="status"
                        value={status}
                        checked={createForm.status === status}
                        onChange={(e) => setCreateForm({ ...createForm, status: e.target.value as AttendanceStatus })}
                      />
                      {status}
                    </label>
                  ))}
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea
                  className="form-textarea"
                  value={createForm.notes}
                  onChange={(e) => setCreateForm({ ...createForm, notes: e.target.value })}
                  placeholder="Optional notes..."
                />
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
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