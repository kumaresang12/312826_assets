import { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { 
  get_attendance, 
  create_attendance, 
  update_attendance,
  create_dispute,
  get_students
} from '../api-client'
import type { 
  AttendanceResponse, 
  AttendanceListParams, 
  CreateAttendanceInput,
  CreateDisputeInput,
  AttendanceStatus,
  StudentResponse,
  AttendanceRequest
} from '../types'
import { ATTENDANCE_STATUS_OPTIONS } from '../types'

export default function AttendancePage() {
  const [attendance, setAttendance] = useState<AttendanceResponse[]>([])
  const [students, setStudents] = useState<StudentResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [showDisputeModal, setShowDisputeModal] = useState(false)
  const [selectedAttendance, setSelectedAttendance] = useState<AttendanceResponse | null>(null)
  const [filters, setFilters] = useState<AttendanceListParams>({})
  const [formData, setFormData] = useState<CreateAttendanceInput>({
    student_id: '',
    date: new Date().toISOString().split('T')[0],
    status: 'present'
  })
  const [disputeForm, setDisputeForm] = useState<CreateDisputeInput>({
    attendance_id: '',
    student_id: '',
    reason: ''
  })

  const loadAttendance = async (params: AttendanceListParams = {}) => {
    try {
      setLoading(true)
      const response = await get_attendance(params)
      setAttendance(response.attendance)
      setError(null)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadStudents = async () => {
    try {
      const response = await get_students({ page_size: 100 })
      setStudents(response.students)
    } catch (err) {
      console.error('Failed to load students:', err)
    }
  }

  useEffect(() => {
    loadAttendance(filters)
    loadStudents()
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleFilterChange = (key: keyof AttendanceListParams, value: string | string[]) => {
    setFilters(prev => ({
      ...prev,
      [key]: value || undefined
    }))
  }

  const handleStatusFilterChange = (status: AttendanceStatus, checked: boolean) => {
    setFilters(prev => {
      const currentStatus = prev.status || []
      if (checked) {
        return { ...prev, status: [...currentStatus, status] }
      } else {
        return { ...prev, status: currentStatus.filter(s => s !== status) }
      }
    })
  }

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newAttendance = await create_attendance(formData)
      setAttendance(prev => [...prev, newAttendance])
      setShowCreateModal(false)
      setFormData({
        student_id: '',
        date: new Date().toISOString().split('T')[0],
        status: 'present'
      })
      setToast('Attendance record created successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedAttendance) return
    
    try {
      const updatedAttendance = await update_attendance(selectedAttendance.id, formData)
      setAttendance(prev => 
        prev.map(a => a.id === selectedAttendance.id ? updatedAttendance : a)
      )
      setShowEditModal(false)
      setSelectedAttendance(null)
      setToast('Attendance record updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleDisputeSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await create_dispute(disputeForm)
      setShowDisputeModal(false)
      setDisputeForm({
        attendance_id: '',
        student_id: '',
        reason: ''
      })
      setToast('Dispute created successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const openEditModal = (record: AttendanceResponse) => {
    setSelectedAttendance(record)
    setFormData({
      student_id: record.student_id,
      date: record.date,
      status: record.status,
      period: record.period || undefined,
      notes: record.notes || undefined,
      recorded_by: record.recorded_by || undefined
    })
    setShowEditModal(true)
  }

  const openDisputeModal = (record: AttendanceResponse) => {
    setDisputeForm({
      attendance_id: record.id,
      student_id: record.student_id,
      reason: ''
    })
    setShowDisputeModal(true)
  }

  const handleStatusChange = async (record: AttendanceResponse, newStatus: AttendanceStatus) => {
    try {
      const requestData: AttendanceRequest = {
        student_id: record.student_id,
        date: record.date,
        status: newStatus,
        period: record.period || undefined,
        notes: record.notes || undefined,
        recorded_by: record.recorded_by || undefined
      }
      const updatedAttendance = await update_attendance(record.id, requestData)
      setAttendance(prev => 
        prev.map(a => a.id === record.id ? updatedAttendance : a)
      )
      setToast('Status updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const getStudentName = (studentId: string) => {
    const student = students.find(s => s.id === studentId)
    return student ? `${student.first_name} ${student.last_name}` : 'Unknown Student'
  }

  const columns: Column<AttendanceResponse>[] = [
    {
      key: 'date',
      header: 'Date'
    },
    {
      key: 'student_id',
      header: 'Student',
      render: (value) => getStudentName(String(value))
    },
    {
      key: 'student_id',
      header: 'Grade',
      render: (value) => {
        const student = students.find(s => s.id === value)
        return student?.grade || ''
      }
    },
    {
      key: 'status',
      header: 'Status',
      render: (_, row) => (
        <select
          value={row.status}
          onChange={(e) => handleStatusChange(row, e.target.value as AttendanceStatus)}
          className={`form-select status-badge status-${row.status}`}
        >
          {ATTENDANCE_STATUS_OPTIONS.map(status => (
            <option key={status} value={status}>{status}</option>
          ))}
        </select>
      )
    },
    {
      key: 'period',
      header: 'Period',
      render: (value) => value || '-'
    },
    {
      key: 'notes',
      header: 'Notes',
      render: (value) => value || '-'
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button
            onClick={() => openEditModal(row)}
            className="btn btn-sm btn-secondary"
          >
            Edit
          </button>
          <button
            onClick={() => openDisputeModal(row)}
            className="btn btn-sm btn-secondary"
          >
            Dispute
          </button>
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Attendance</h1>
        <p className="page-subtitle">Track and manage student attendance records</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Attendance Records</h2>
          <button 
            onClick={() => setShowCreateModal(true)}
            className="btn btn-primary"
          >
            + Record Attendance
          </button>
        </div>

        <div className="filters">
          <div className="form-group">
            <label className="form-label">Date</label>
            <input
              type="date"
              className="form-input"
              value={filters.date || ''}
              onChange={(e) => handleFilterChange('date', e.target.value)}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Student</label>
            <select
              className="form-select"
              value={filters.student_id || ''}
              onChange={(e) => handleFilterChange('student_id', e.target.value)}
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
            <div className="checkbox-group">
              {ATTENDANCE_STATUS_OPTIONS.map(status => (
                <div key={status} className="checkbox-item">
                  <input
                    type="checkbox"
                    checked={filters.status?.includes(status) || false}
                    onChange={(e) => handleStatusFilterChange(status, e.target.checked)}
                  />
                  <label>{status}</label>
                </div>
              ))}
            </div>
          </div>
        </div>

        <DataTable
          data={attendance}
          columns={columns}
          loading={loading}
          error={error}
          emptyMessage="No attendance records found"
        />
      </div>

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Record Attendance</h3>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Student *</label>
                  <select
                    className="form-select"
                    required
                    value={formData.student_id}
                    onChange={(e) => setFormData(prev => ({...prev, student_id: e.target.value}))}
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
                  <label className="form-label">Date *</label>
                  <input
                    type="date"
                    className="form-input"
                    required
                    value={formData.date}
                    onChange={(e) => setFormData(prev => ({...prev, date: e.target.value}))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Status *</label>
                  <select
                    className="form-select"
                    required
                    value={formData.status}
                    onChange={(e) => setFormData(prev => ({...prev, status: e.target.value as AttendanceStatus}))}
                  >
                    {ATTENDANCE_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Period</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.period || ''}
                    onChange={(e) => setFormData(prev => ({...prev, period: e.target.value || undefined}))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea
                    className="form-textarea"
                    value={formData.notes || ''}
                    onChange={(e) => setFormData(prev => ({...prev, notes: e.target.value || undefined}))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Recorded By</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.recorded_by || ''}
                    onChange={(e) => setFormData(prev => ({...prev, recorded_by: e.target.value || undefined}))}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="btn btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Record Attendance
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && selectedAttendance && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Attendance</h3>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Student *</label>
                  <select
                    className="form-select"
                    required
                    value={formData.student_id}
                    onChange={(e) => setFormData(prev => ({...prev, student_id: e.target.value}))}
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
                  <label className="form-label">Date *</label>
                  <input
                    type="date"
                    className="form-input"
                    required
                    value={formData.date}
                    onChange={(e) => setFormData(prev => ({...prev, date: e.target.value}))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Status *</label>
                  <select
                    className="form-select"
                    required
                    value={formData.status}
                    onChange={(e) => setFormData(prev => ({...prev, status: e.target.value as AttendanceStatus}))}
                  >
                    {ATTENDANCE_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Period</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.period || ''}
                    onChange={(e) => setFormData(prev => ({...prev, period: e.target.value || undefined}))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea
                    className="form-textarea"
                    value={formData.notes || ''}
                    onChange={(e) => setFormData(prev => ({...prev, notes: e.target.value || undefined}))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Recorded By</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.recorded_by || ''}
                    onChange={(e) => setFormData(prev => ({...prev, recorded_by: e.target.value || undefined}))}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  className="btn btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update Attendance
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showDisputeModal && (
        <div className="modal-overlay" onClick={() => setShowDisputeModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Create Dispute</h3>
            </div>
            <form onSubmit={handleDisputeSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Reason *</label>
                  <textarea
                    className="form-textarea"
                    required
                    value={disputeForm.reason}
                    onChange={(e) => setDisputeForm(prev => ({...prev, reason: e.target.value}))}
                    placeholder="Describe the reason for disputing this attendance record..."
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Evidence Description</label>
                  <textarea
                    className="form-textarea"
                    value={disputeForm.evidence_description || ''}
                    onChange={(e) => setDisputeForm(prev => ({...prev, evidence_description: e.target.value || undefined}))}
                    placeholder="Provide any supporting evidence or additional details..."
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  onClick={() => setShowDisputeModal(false)}
                  className="btn btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create Dispute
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