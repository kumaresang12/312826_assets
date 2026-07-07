import { useState, useEffect } from 'react'
import { get_attendance_records, get_students, get_classes, update_attendance_record } from '../api-client'
import DataTable, { Column } from '../components/DataTable'
import type { AttendanceRecordResponse, AttendanceListParams, StudentResponse, ClassResponse, AttendanceRecordRequest } from '../types'
import { ATTENDANCE_STATUS_OPTIONS } from '../types'

export default function AttendancePage() {
  const [records, setRecords] = useState<AttendanceRecordResponse[]>([])
  const [students, setStudents] = useState<StudentResponse[]>([])
  const [classes, setClasses] = useState<ClassResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState<AttendanceListParams>({})
  const [selectedStatuses, setSelectedStatuses] = useState<string[]>([])
  const [editRecord, setEditRecord] = useState<AttendanceRecordResponse | null>(null)
  const [editForm, setEditForm] = useState<AttendanceRecordRequest>({ status: 'present' })
  const [toast, setToast] = useState<string | null>(null)
  const [updating, setUpdating] = useState(false)

  useEffect(() => {
    loadData()
    loadStudentsAndClasses()
  }, [])

  useEffect(() => {
    loadData()
  }, [filters])

  useEffect(() => {
    setFilters({ ...filters, status: selectedStatuses.length > 0 ? selectedStatuses[0] : undefined })
  }, [selectedStatuses])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const loadData = async () => {
    setLoading(true)
    try {
      const response = await get_attendance_records(filters)
      setRecords(response.records)
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadStudentsAndClasses = async () => {
    try {
      const [studentsRes, classesRes] = await Promise.all([
        get_students(),
        get_classes()
      ])
      setStudents(studentsRes.students)
      setClasses(classesRes.classes)
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const handleStatusFilter = (status: string, checked: boolean) => {
    if (checked) {
      setSelectedStatuses([...selectedStatuses, status])
    } else {
      setSelectedStatuses(selectedStatuses.filter(s => s !== status))
    }
  }

  const handleEdit = (record: AttendanceRecordResponse) => {
    setEditRecord(record)
    setEditForm({
      status: record.status,
      notes: record.notes || ''
    })
  }

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editRecord) return

    setUpdating(true)
    try {
      const updated = await update_attendance_record(editRecord.id, editForm)
      setRecords(records.map(r => r.id === updated.id ? updated : r))
      setEditRecord(null)
      setToast('Attendance record updated successfully!')
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setUpdating(false)
    }
  }

  const getStudentName = (studentId: string) => {
    const student = students.find(s => s.id === studentId)
    return student ? `${student.first_name} ${student.last_name}` : 'Unknown'
  }

  const getClassName = (classId: string) => {
    const cls = classes.find(c => c.id === classId)
    return cls ? cls.name : 'Unknown'
  }

  const columns: Column<AttendanceRecordResponse>[] = [
    {
      key: 'student_id',
      header: 'Student',
      render: (value) => getStudentName(String(value))
    },
    {
      key: 'class_id',
      header: 'Class',
      render: (value) => getClassName(String(value))
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => (
        <span className={`status-pill status-${value}`}>
          {String(value)}
        </span>
      )
    },
    {
      key: 'method',
      header: 'Method',
      render: (value) => String(value).replace('_', ' ')
    },
    {
      key: 'checked_in_at',
      header: 'Check-in Time',
      render: (value) => value ? new Date(String(value)).toLocaleString() : '-'
    },
    {
      key: 'location',
      header: 'Location',
      render: (value) => String(value || '-')
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions-cell">
          <button
            className="icon-btn"
            onClick={() => handleEdit(row)}
          >
            ✏️
          </button>
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1>Attendance Records</h1>
        <div className="page-actions">
          <button className="btn" onClick={() => loadData()}>
            Refresh
          </button>
        </div>
      </div>

      <div className="filters-section">
        <div className="filters-row">
          <div className="filter-group">
            <label className="filter-label">Student</label>
            <select
              className="select"
              value={filters.student_id || ''}
              onChange={(e) => setFilters({ ...filters, student_id: e.target.value || undefined })}
            >
              <option value="">All students</option>
              {students.map((student) => (
                <option key={student.id} value={student.id}>
                  {student.first_name} {student.last_name}
                </option>
              ))}
            </select>
          </div>

          <div className="filter-group">
            <label className="filter-label">Class</label>
            <select
              className="select"
              value={filters.class_id || ''}
              onChange={(e) => setFilters({ ...filters, class_id: e.target.value || undefined })}
            >
              <option value="">All classes</option>
              {classes.map((cls) => (
                <option key={cls.id} value={cls.id}>
                  {cls.name}
                </option>
              ))}
            </select>
          </div>

          <div className="filter-group">
            <label className="filter-label">Status</label>
            <div className="checkbox-group">
              {ATTENDANCE_STATUS_OPTIONS.map((status) => (
                <div key={status} className="checkbox-item">
                  <input
                    type="checkbox"
                    id={`status-${status}`}
                    checked={selectedStatuses.includes(status)}
                    onChange={(e) => handleStatusFilter(status, e.target.checked)}
                  />
                  <label htmlFor={`status-${status}`}>{status}</label>
                </div>
              ))}
            </div>
          </div>

          <div className="filter-group">
            <label className="filter-label">Date From</label>
            <input
              type="date"
              className="input"
              value={filters.date_from || ''}
              onChange={(e) => setFilters({ ...filters, date_from: e.target.value || undefined })}
            />
          </div>

          <div className="filter-group">
            <label className="filter-label">Date To</label>
            <input
              type="date"
              className="input"
              value={filters.date_to || ''}
              onChange={(e) => setFilters({ ...filters, date_to: e.target.value || undefined })}
            />
          </div>
        </div>
      </div>

      <DataTable
        data={records}
        columns={columns}
        loading={loading}
        emptyMessage="No attendance records found"
      />

      {editRecord && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Edit Attendance Record</h3>
            </div>
            <form onSubmit={handleUpdate}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-select"
                    value={editForm.status}
                    onChange={(e) => setEditForm({ ...editForm, status: e.target.value as any })}
                  >
                    {ATTENDANCE_STATUS_OPTIONS.map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea
                    className="form-textarea"
                    value={editForm.notes || ''}
                    onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })}
                    placeholder="Additional notes..."
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn"
                  onClick={() => setEditRecord(null)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={updating}
                >
                  {updating ? 'Updating...' : 'Update'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('success') ? 'success' : 'error'}`}>
          {toast}
        </div>
      )}
    </div>
  )
}