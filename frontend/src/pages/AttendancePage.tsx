import React, { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { get_attendance, get_classes, get_students, mark_class_attendance } from '../api-client'
import type { AttendanceResponse, AttendanceListParams, ClassResponse, StudentResponse, BulkAttendanceRequest } from '../types'
import { ATTENDANCE_STATUS_OPTIONS } from '../types'

export default function AttendancePage() {
  const [attendance, setAttendance] = useState<AttendanceResponse[]>([])
  const [classes, setClasses] = useState<ClassResponse[]>([])
  const [students, setStudents] = useState<StudentResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState<AttendanceListParams>({})
  const [showModal, setShowModal] = useState(false)
  const [selectedClassId, setSelectedClassId] = useState('')
  const [selectedDate, setSelectedDate] = useState('')
  const [attendanceRecords, setAttendanceRecords] = useState<{[key: string]: string}>({})
  const [toast, setToast] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [pageSize] = useState(50)

  useEffect(() => {
    loadData()
  }, [filters])

  useEffect(() => {
    loadClasses()
  }, [])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const loadData = async () => {
    setLoading(true)
    try {
      const result = await get_attendance({ ...filters, page, page_size: pageSize })
      setAttendance(result.attendance)
      setTotal(result.total)
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadClasses = async () => {
    try {
      const result = await get_classes()
      setClasses(result.classes)
    } catch (error) {
      console.error('Failed to load classes:', error)
    }
  }

  const loadStudentsForClass = async (classId: string) => {
    try {
      const result = await get_students({ class_id: classId })
      setStudents(result.students)
      const initialRecords: {[key: string]: string} = {}
      result.students.forEach(student => {
        initialRecords[student.id] = 'present'
      })
      setAttendanceRecords(initialRecords)
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const handleMarkAttendance = () => {
    setSelectedClassId('')
    setSelectedDate(new Date().toISOString().split('T')[0])
    setStudents([])
    setAttendanceRecords({})
    setShowModal(true)
  }

  const handleClassChange = (classId: string) => {
    setSelectedClassId(classId)
    if (classId) {
      loadStudentsForClass(classId)
    } else {
      setStudents([])
      setAttendanceRecords({})
    }
  }

  const handleSubmitAttendance = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedClassId || !selectedDate) return
    
    setSubmitting(true)
    try {
      const records = Object.entries(attendanceRecords).map(([student_id, status]) => ({
        student_id,
        status: status as 'present' | 'absent' | 'late' | 'excused'
      }))

      const data: BulkAttendanceRequest = {
        class_id: selectedClassId,
        date: selectedDate,
        records
      }

      await mark_class_attendance(data)
      setToast('Attendance marked successfully')
      setShowModal(false)
      loadData()
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleFilterChange = (key: keyof AttendanceListParams, value: string) => {
    setFilters(prev => ({
      ...prev,
      [key]: value || undefined,
      page: 1
    }))
    setPage(1)
  }

  const columns: Column<AttendanceResponse>[] = [
    { key: 'date', header: 'Date' },
    { key: 'student_name', header: 'Student' },
    { key: 'class_name', header: 'Class' },
    { 
      key: 'status', 
      header: 'Status',
      render: (value) => (
        <span className={`status-pill status-${value}`}>
          {String(value)}
        </span>
      )
    },
    { key: 'marked_by_name', header: 'Marked By' }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Attendance</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button
            onClick={() => loadData()}
            className="btn btn-secondary"
          >
            🔄 Refresh
          </button>
          <button
            onClick={handleMarkAttendance}
            className="btn btn-primary"
          >
            📋 Mark Attendance
          </button>
        </div>
      </div>

      <div className="page-filters">
        <div className="filter-group">
          <label className="filter-label">Class</label>
          <select
            className="select"
            value={filters.class_id || ''}
            onChange={(e) => handleFilterChange('class_id', e.target.value)}
          >
            <option value="">All Classes</option>
            {classes.map((cls) => (
              <option key={cls.id} value={cls.id}>{cls.name}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Date</label>
          <input
            type="date"
            className="input"
            value={filters.date || ''}
            onChange={(e) => handleFilterChange('date', e.target.value)}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Date From</label>
          <input
            type="date"
            className="input"
            value={filters.date_from || ''}
            onChange={(e) => handleFilterChange('date_from', e.target.value)}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Date To</label>
          <input
            type="date"
            className="input"
            value={filters.date_to || ''}
            onChange={(e) => handleFilterChange('date_to', e.target.value)}
          />
        </div>
      </div>

      <div className="card">
        <DataTable
          data={attendance}
          columns={columns}
          loading={loading}
        />
        {!loading && total > pageSize && (
          <div className="pagination">
            <button
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page === 1}
              className="btn btn-secondary"
            >
              Previous
            </button>
            <span className="pagination-info">
              Page {page} of {Math.ceil(total / pageSize)} ({total} total)
            </span>
            <button
              onClick={() => setPage(p => p + 1)}
              disabled={page >= Math.ceil(total / pageSize)}
              className="btn btn-secondary"
            >
              Next
            </button>
          </div>
        )}
      </div>

      {showModal && (
        <div className="modal">
          <div className="modal-content" style={{ maxWidth: '600px' }}>
            <div className="modal-header">
              <h2 className="modal-title">Mark Class Attendance</h2>
              <button
                onClick={() => setShowModal(false)}
                className="modal-close"
              >
                ×
              </button>
            </div>
            <form onSubmit={handleSubmitAttendance}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">
                    Class <span className="form-required">*</span>
                  </label>
                  <select
                    className="form-select"
                    value={selectedClassId}
                    onChange={(e) => handleClassChange(e.target.value)}
                    required
                  >
                    <option value="">Select Class</option>
                    {classes.map((cls) => (
                      <option key={cls.id} value={cls.id}>{cls.name}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">
                    Date <span className="form-required">*</span>
                  </label>
                  <input
                    type="date"
                    className="form-input"
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    required
                  />
                </div>
                {students.length > 0 && (
                  <div className="form-group">
                    <label className="form-label">Students</label>
                    <div style={{ maxHeight: '300px', overflowY: 'auto', border: '1px solid var(--gray-300)', borderRadius: 'var(--border-radius)', padding: '0.5rem' }}>
                      {students.map((student) => (
                        <div key={student.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.5rem 0', borderBottom: '1px solid var(--gray-200)' }}>
                          <span>{student.full_name}</span>
                          <select
                            className="form-select"
                            style={{ width: '120px' }}
                            value={attendanceRecords[student.id] || 'present'}
                            onChange={(e) => setAttendanceRecords(prev => ({ ...prev, [student.id]: e.target.value }))}
                          >
                            {ATTENDANCE_STATUS_OPTIONS.map((status) => (
                              <option key={status} value={status}>{status}</option>
                            ))}
                          </select>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="btn btn-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting || !selectedClassId || students.length === 0}
                  className="btn btn-primary"
                >
                  {submitting ? 'Marking...' : 'Mark Attendance'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('successfully') ? 'toast-success' : 'toast-error'}`}>
          {toast}
        </div>
      )}
    </div>
  )
}