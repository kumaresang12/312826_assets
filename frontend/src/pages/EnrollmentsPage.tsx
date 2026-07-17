import { useState, useEffect } from 'react'
import { get_enrollments, create_enrollment, update_enrollment, delete_enrollment, get_students, get_courses } from '../api-client'
import type { EnrollmentResponse, EnrollmentListParams, CreateEnrollmentRequest, UpdateEnrollmentRequest, EnrollmentResponseStatus, StudentResponse, CourseResponse } from '../types'
import { ENROLLMENT_RESPONSE_STATUS_OPTIONS } from '../types'
import DataTable, { Column } from '../components/DataTable'

export default function EnrollmentsPage() {
  const [enrollments, setEnrollments] = useState<EnrollmentResponse[]>([])
  const [students, setStudents] = useState<StudentResponse[]>([])
  const [courses, setCourses] = useState<CourseResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filters, setFilters] = useState<EnrollmentListParams>({})
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editingEnrollment, setEditingEnrollment] = useState<EnrollmentResponse | null>(null)
  const [createForm, setCreateForm] = useState<CreateEnrollmentRequest>({
    student_id: '',
    course_id: '',
    semester: '',
    notes: ''
  })
  const [editForm, setEditForm] = useState<UpdateEnrollmentRequest | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  const loadData = async (params: EnrollmentListParams = {}) => {
    try {
      setLoading(true)
      const data = await get_enrollments(params)
      setEnrollments(data.items)
      setError(null)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadOptions = async () => {
    try {
      const [studentsRes, coursesRes] = await Promise.all([
        get_students({ page_size: 100 }),
        get_courses({ page_size: 100 })
      ])
      setStudents(studentsRes.items)
      setCourses(coursesRes.items)
    } catch (err) {
      console.error('Failed to load options:', err)
    }
  }

  useEffect(() => {
    loadData(filters)
  }, [filters])

  useEffect(() => {
    loadOptions()
  }, [])

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newEnrollment = await create_enrollment(createForm)
      setEnrollments(prev => [newEnrollment, ...prev])
      setShowCreateModal(false)
      setCreateForm({
        student_id: '',
        course_id: '',
        semester: '',
        notes: ''
      })
      setToast('Enrollment created successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingEnrollment || !editForm) return
    try {
      const updatedEnrollment = await update_enrollment(editingEnrollment.id, editForm)
      setEnrollments(prev => prev.map(e => e.id === editingEnrollment.id ? updatedEnrollment : e))
      setShowEditModal(false)
      setEditingEnrollment(null)
      setEditForm(null)
      setToast('Enrollment updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this enrollment?')) return
    try {
      await delete_enrollment(id)
      setEnrollments(prev => prev.filter(e => e.id !== id))
      setToast('Enrollment deleted successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleStatusUpdate = async (id: string, status: EnrollmentResponseStatus) => {
    try {
      const updatedEnrollment = await update_enrollment(id, { status })
      setEnrollments(prev => prev.map(e => e.id === id ? updatedEnrollment : e))
      setToast('Status updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const openEditModal = (enrollment: EnrollmentResponse) => {
    setEditingEnrollment(enrollment)
    setEditForm({
      status: enrollment.status,
      grade: enrollment.grade || '',
      completion_date: enrollment.completion_date || '',
      notes: enrollment.notes || ''
    })
    setShowEditModal(true)
  }

  const columns: Column<EnrollmentResponse>[] = [
    {
      key: 'enrollment_number',
      header: 'Enrollment #',
      render: (value) => <span className="monospace">{value}</span>
    },
    { key: 'student_name', header: 'Student' },
    { key: 'course_name', header: 'Course' },
    {
      key: 'course_code',
      header: 'Code',
      render: (value) => <span className="monospace">{value}</span>
    },
    {
      key: 'status',
      header: 'Status',
      render: (value, row) => (
        <select
          className={`status-pill status-${value}`}
          value={value as string}
          onChange={(e) => handleStatusUpdate(row.id, e.target.value as EnrollmentResponseStatus)}
        >
          {ENROLLMENT_RESPONSE_STATUS_OPTIONS.map(status => (
            <option key={status} value={status}>{status}</option>
          ))}
        </select>
      )
    },
    { key: 'semester', header: 'Semester', render: (value) => value || 'N/A' },
    { key: 'enrolled_at', header: 'Enrolled', render: (value) => new Date(value as string).toLocaleDateString() },
    {
      key: 'id',
      header: 'Actions',
      render: (value, row) => (
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button onClick={() => openEditModal(row)} className="icon-button">✏️</button>
          <button onClick={() => handleDelete(value as string)} className="icon-button">🗑️</button>
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Enrollments</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button onClick={() => loadData(filters)} className="button button-secondary">🔄 Refresh</button>
          <button onClick={() => setShowCreateModal(true)} className="button button-primary">+ Add Enrollment</button>
        </div>
      </div>

      <div className="filter-bar">
        <div className="form-group">
          <select
            className="form-select"
            value={filters.student_id || ''}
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
          <select
            className="form-select"
            value={filters.course_id || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, course_id: e.target.value || undefined }))}
          >
            <option value="">All Courses</option>
            {courses.map(course => (
              <option key={course.id} value={course.id}>
                {course.name} ({course.code})
              </option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <select
            className="form-select"
            value={filters.status || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value as EnrollmentResponseStatus || undefined }))}
          >
            <option value="">All Statuses</option>
            {ENROLLMENT_RESPONSE_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <input
            type="text"
            placeholder="Semester"
            className="form-input"
            value={filters.semester || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, semester: e.target.value || undefined }))}
          />
        </div>
      </div>

      {error && (
        <div className="card">
          <div className="card-content">
            <p style={{ color: 'var(--error)' }}>Error: {error}</p>
          </div>
        </div>
      )}

      <DataTable
        data={enrollments}
        columns={columns}
        loading={loading}
        emptyMessage="No enrollments found"
      />

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add New Enrollment</h2>
              <button onClick={() => setShowCreateModal(false)} className="modal-close">×</button>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Student *</label>
                  <select
                    required
                    className="form-select"
                    value={createForm.student_id}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, student_id: e.target.value }))}
                  >
                    <option value="">Select a student</option>
                    {students.map(student => (
                      <option key={student.id} value={student.id}>
                        {student.first_name} {student.last_name} ({student.email})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Course *</label>
                  <select
                    required
                    className="form-select"
                    value={createForm.course_id}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, course_id: e.target.value }))}
                  >
                    <option value="">Select a course</option>
                    {courses.map(course => (
                      <option key={course.id} value={course.id}>
                        {course.name} ({course.code}) - {course.credits} credits
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Semester</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="e.g., Fall 2024"
                    value={createForm.semester || ''}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, semester: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea
                    className="form-textarea"
                    value={createForm.notes || ''}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, notes: e.target.value }))}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" onClick={() => setShowCreateModal(false)} className="button button-secondary">Cancel</button>
                <button type="submit" className="button button-primary">Create Enrollment</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && editForm && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Enrollment</h2>
              <button onClick={() => setShowEditModal(false)} className="modal-close">×</button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-select"
                    value={editForm.status || ''}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, status: e.target.value as EnrollmentResponseStatus } : null)}
                  >
                    {ENROLLMENT_RESPONSE_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Grade</label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="e.g., A, B+, 95"
                      value={editForm.grade || ''}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, grade: e.target.value } : null)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Completion Date</label>
                    <input
                      type="date"
                      className="form-input"
                      value={editForm.completion_date || ''}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, completion_date: e.target.value } : null)}
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea
                    className="form-textarea"
                    value={editForm.notes || ''}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, notes: e.target.value } : null)}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" onClick={() => setShowEditModal(false)} className="button button-secondary">Cancel</button>
                <button type="submit" className="button button-primary">Update Enrollment</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast toast-success">
          {toast}
          <button onClick={() => setToast(null)} style={{ marginLeft: 'auto', background: 'none', border: 'none' }}>×</button>
        </div>
      )}
    </div>
  )
}