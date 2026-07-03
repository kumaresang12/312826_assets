import { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { get_attendance_records, create_attendance_record, update_attendance_record, get_students, get_classes } from '../api-client'
import type { AttendanceResponse, AttendanceRequest, AttendanceListParams, StudentResponse, ClassResponse, AttendanceStatus, RecordingMethod } from '../types'
import { ATTENDANCE_STATUS_OPTIONS, RECORDING_METHOD_OPTIONS } from '../types'

export default function AttendancePage() {
  const [attendance, setAttendance] = useState<AttendanceResponse[]>([])
  const [students, setStudents] = useState<StudentResponse[]>([])
  const [classes, setClasses] = useState<ClassResponse[]>([])
  const [loading, setLoading] = useState(false)
  const [filters, setFilters] = useState<AttendanceListParams>({})
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editingAttendance, setEditingAttendance] = useState<AttendanceResponse | null>(null)
  const [formData, setFormData] = useState<AttendanceRequest>({
    student_id: '',
    class_id: '',
    class_date: new Date().toISOString().split('T')[0],
    status: 'present',
    recording_method: 'manual',
    check_in_time: '',
    absence_reason: '',
    instructor_notes: ''
  })
  const [toast, setToast] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    basic: true,
    dates: true,
    status: false,
    method: false
  })

  const loadAttendance = async (params: AttendanceListParams = {}) => {
    setLoading(true)
    try {
      const response = await get_attendance_records(params)
      setAttendance(response.items)
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadStudents = async () => {
    try {
      const response = await get_students({ status: 'active' })
      setStudents(response.items)
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const loadClasses = async () => {
    try {
      const response = await get_classes({ status: 'active' })
      setClasses(response.items)
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  useEffect(() => {
    loadAttendance(filters)
  }, [filters])

  useEffect(() => {
    loadStudents()
    loadClasses()
  }, [])

  const handleFilterChange = (key: keyof AttendanceListParams, value: string | string[]) => {
    setFilters(prev => ({ ...prev, [key]: value && (Array.isArray(value) ? value.length > 0 : true) ? value : undefined }))
  }

  const handleStatusFilterChange = (status: AttendanceStatus, checked: boolean) => {
    const currentStatuses = filters.status || []
    const newStatuses = checked
      ? [...currentStatuses, status]
      : currentStatuses.filter(s => s !== status)
    handleFilterChange('status', newStatuses)
  }

  const handleMethodFilterChange = (method: RecordingMethod, checked: boolean) => {
    const currentMethods = filters.recording_method || []
    const newMethods = checked
      ? [...currentMethods, method]
      : currentMethods.filter(m => m !== method)
    handleFilterChange('recording_method', newMethods)
  }

  const handleCreate = async () => {
    setSaving(true)
    try {
      const created = await create_attendance_record(formData)
      setAttendance(prev => [created, ...prev])
      setShowCreateModal(false)
      setFormData({
        student_id: '',
        class_id: '',
        class_date: new Date().toISOString().split('T')[0],
        status: 'present',
        recording_method: 'manual',
        check_in_time: '',
        absence_reason: '',
        instructor_notes: ''
      })
      setToast('Attendance recorded successfully')
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setSaving(false)
    }
  }

  const handleEdit = async () => {
    if (!editingAttendance) return
    setSaving(true)
    try {
      const updateData = {
        status: formData.status,
        check_in_time: formData.check_in_time || null,
        absence_reason: formData.absence_reason || null,
        instructor_notes: formData.instructor_notes || null
      }
      const updated = await update_attendance_record(editingAttendance.id, updateData)
      setAttendance(prev => prev.map(a => a.id === updated.id ? updated : a))
      setShowEditModal(false)
      setEditingAttendance(null)
      setToast('Attendance updated successfully')
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setSaving(false)
    }
  }

  const openEditModal = (record: AttendanceResponse) => {
    setEditingAttendance(record)
    setFormData({
      student_id: record.student_id,
      class_id: record.class_id,
      class_date: record.class_date,
      status: record.status,
      recording_method: record.recording_method,
      check_in_time: record.check_in_time || '',
      absence_reason: record.absence_reason || '',
      instructor_notes: record.instructor_notes || ''
    })
    setShowEditModal(true)
  }

  const toggleSection = (section: string) => {
    setOpenSections(prev => ({ ...prev, [section]: !prev[section] }))
  }

  const columns: Column<AttendanceResponse>[] = [
    { key: 'student_name', header: 'Student' },
    { key: 'class_name', header: 'Class' },
    {
      key: 'class_date',
      header: 'Date',
      render: (value) => new Date(String(value)).toLocaleDateString()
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
      key: 'recording_method',
      header: 'Method',
      render: (value) => (
        <span className={`status-pill method-${value}`}>
          {String(value).replace('_', ' ')}
        </span>
      )
    },
    { key: 'check_in_time', header: 'Check-in Time' },
    {
      key: 'recorded_at',
      header: 'Recorded',
      render: (value) => new Date(String(value)).toLocaleString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button
            className="btn btn-sm btn-secondary"
            onClick={() => openEditModal(row)}
          >
            Edit
          </button>
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Attendance Records</h1>
        <p className="page-subtitle">Track and manage student attendance</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">All Attendance Records</h2>
          <button
            className="btn btn-primary"
            onClick={() => setShowCreateModal(true)}
          >
            + Record Attendance
          </button>
        </div>
        <div className="card-body">
          <div className="filters">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }} onClick={() => toggleSection('basic')}>
                <span style={{ fontSize: '0.875rem', fontWeight: '500' }}>Basic Filters</span>
                <span>{openSections.basic ? '−' : '+'}</span>
              </div>
              {openSections.basic && (
                <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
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
                    <label className="form-label">Class</label>
                    <select
                      className="form-select"
                      value={filters.class_id || ''}
                      onChange={(e) => handleFilterChange('class_id', e.target.value)}
                    >
                      <option value="">All Classes</option>
                      {classes.map(cls => (
                        <option key={cls.id} value={cls.id}>
                          {cls.class_name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }} onClick={() => toggleSection('dates')}>
                <span style={{ fontSize: '0.875rem', fontWeight: '500' }}>Date Range</span>
                <span>{openSections.dates ? '−' : '+'}</span>
              </div>
              {openSections.dates && (
                <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                  <div className="form-group">
                    <label className="form-label">From Date</label>
                    <input
                      type="date"
                      className="form-input"
                      value={filters.date_from || ''}
                      onChange={(e) => handleFilterChange('date_from', e.target.value)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">To Date</label>
                    <input
                      type="date"
                      className="form-input"
                      value={filters.date_to || ''}
                      onChange={(e) => handleFilterChange('date_to', e.target.value)}
                    />
                  </div>
                </div>
              )}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }} onClick={() => toggleSection('status')}>
                <span style={{ fontSize: '0.875rem', fontWeight: '500' }}>Status Filter</span>
                <span>{openSections.status ? '−' : '+'}</span>
              </div>
              {openSections.status && (
                <div className="checkbox-group">
                  {ATTENDANCE_STATUS_OPTIONS.map(status => (
                    <div key={status} className="checkbox-item">
                      <input
                        type="checkbox"
                        id={`status-${status}`}
                        checked={(filters.status || []).includes(status)}
                        onChange={(e) => handleStatusFilterChange(status, e.target.checked)}
                      />
                      <label htmlFor={`status-${status}`}>{status}</label>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }} onClick={() => toggleSection('method')}>
                <span style={{ fontSize: '0.875rem', fontWeight: '500' }}>Recording Method</span>
                <span>{openSections.method ? '−' : '+'}</span>
              </div>
              {openSections.method && (
                <div className="checkbox-group">
                  {RECORDING_METHOD_OPTIONS.map(method => (
                    <div key={method} className="checkbox-item">
                      <input
                        type="checkbox"
                        id={`method-${method}`}
                        checked={(filters.recording_method || []).includes(method)}
                        onChange={(e) => handleMethodFilterChange(method, e.target.checked)}
                      />
                      <label htmlFor={`method-${method}`}>{method.replace('_', ' ')}</label>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <DataTable
            data={attendance}
            columns={columns}
            loading={loading}
            emptyMessage="No attendance records found"
          />
        </div>
      </div>

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Record Attendance</h3>
            </div>
            <div className="modal-body">
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Student *</label>
                  <select
                    className="form-select"
                    value={formData.student_id}
                    onChange={(e) => setFormData(prev => ({ ...prev, student_id: e.target.value }))}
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
                    value={formData.class_id}
                    onChange={(e) => setFormData(prev => ({ ...prev, class_id: e.target.value }))}
                  >
                    <option value="">Select Class</option>
                    {classes.map(cls => (
                      <option key={cls.id} value={cls.id}>
                        {cls.class_name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Class Date *</label>
                  <input
                    type="date"
                    className="form-input"
                    value={formData.class_date}
                    onChange={(e) => setFormData(prev => ({ ...prev, class_date: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Status *</label>
                  <select
                    className="form-select"
                    value={formData.status}
                    onChange={(e) => setFormData(prev => ({ ...prev, status: e.target.value as AttendanceStatus }))}
                  >
                    {ATTENDANCE_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Recording Method *</label>
                  <select
                    className="form-select"
                    value={formData.recording_method}
                    onChange={(e) => setFormData(prev => ({ ...prev, recording_method: e.target.value as RecordingMethod }))}
                  >
                    {RECORDING_METHOD_OPTIONS.map(method => (
                      <option key={method} value={method}>{method.replace('_', ' ')}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Check-in Time</label>
                  <input
                    type="time"
                    className="form-input"
                    value={formData.check_in_time || ''}
                    onChange={(e) => setFormData(prev => ({ ...prev, check_in_time: e.target.value }))}
                  />
                </div>
                <div className="form-group form-grid-full">
                  <label className="form-label">Absence Reason</label>
                  <textarea
                    className="form-textarea"
                    value={formData.absence_reason || ''}
                    onChange={(e) => setFormData(prev => ({ ...prev, absence_reason: e.target.value }))}
                    placeholder="Reason for absence (if applicable)"
                  />
                </div>
                <div className="form-group form-grid-full">
                  <label className="form-label">Instructor Notes</label>
                  <textarea
                    className="form-textarea"
                    value={formData.instructor_notes || ''}
                    onChange={(e) => setFormData(prev => ({ ...prev, instructor_notes: e.target.value }))}
                    placeholder="Additional notes from instructor"
                  />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button
                className="btn btn-secondary"
                onClick={() => setShowCreateModal(false)}
              >
                Cancel
              </button>
              <button
                className="btn btn-primary"
                onClick={handleCreate}
                disabled={saving}
              >
                {saving ? 'Recording...' : 'Record Attendance'}
              </button>
            </div>
          </div>
        </div>
      )}

      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Attendance Record</h3>
            </div>
            <div className="modal-body">
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Status *</label>
                  <select
                    className="form-select"
                    value={formData.status}
                    onChange={(e) => setFormData(prev => ({ ...prev, status: e.target.value as AttendanceStatus }))}
                  >
                    {ATTENDANCE_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Check-in Time</label>
                  <input
                    type="time"
                    className="form-input"
                    value={formData.check_in_time || ''}
                    onChange={(e) => setFormData(prev => ({ ...prev, check_in_time: e.target.value }))}
                  />
                </div>
                <div className="form-group form-grid-full">
                  <label className="form-label">Absence Reason</label>
                  <textarea
                    className="form-textarea"
                    value={formData.absence_reason || ''}
                    onChange={(e) => setFormData(prev => ({ ...prev, absence_reason: e.target.value }))}
                    placeholder="Reason for absence (if applicable)"
                  />
                </div>
                <div className="form-group form-grid-full">
                  <label className="form-label">Instructor Notes</label>
                  <textarea
                    className="form-textarea"
                    value={formData.instructor_notes || ''}
                    onChange={(e) => setFormData(prev => ({ ...prev, instructor_notes: e.target.value }))}
                    placeholder="Additional notes from instructor"
                  />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button
                className="btn btn-secondary"
                onClick={() => setShowEditModal(false)}
              >
                Cancel
              </button>
              <button
                className="btn btn-primary"
                onClick={handleEdit}
                disabled={saving}
              >
                {saving ? 'Updating...' : 'Update Record'}
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast" onClick={() => setToast(null)}>
          {toast}
        </div>
      )}
    </div>
  )
}