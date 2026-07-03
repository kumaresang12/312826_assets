import { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { get_students, create_student, update_student } from '../api-client'
import type { StudentResponse, StudentListParams, StudentCreateRequest, StudentUpdateRequest } from '../types'
import { STUDENT_STATUS_OPTIONS, PREFERRED_LANGUAGE_OPTIONS } from '../types'

export default function StudentsPage() {
  const [students, setStudents] = useState<StudentResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [filters, setFilters] = useState<StudentListParams>({})
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editingStudent, setEditingStudent] = useState<StudentResponse | null>(null)
  const [createForm, setCreateForm] = useState<StudentCreateRequest>({
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    program: '',
    preferred_language: 'en'
  })
  const [editForm, setEditForm] = useState<StudentUpdateRequest>({})
  const [submitting, setSubmitting] = useState(false)
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null)
  const [programDebounce, setProgramDebounce] = useState<ReturnType<typeof setTimeout> | null>(null)

  const loadStudents = async (params: StudentListParams = {}) => {
    try {
      setLoading(true)
      const response = await get_students(params)
      setStudents(response.items)
      setError(null)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadStudents(filters)
  }, [filters])

  const handleSearch = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce)
    setSearchDebounce(setTimeout(() => {
      setFilters(prev => ({ ...prev, search: value || undefined }))
    }, 300))
  }

  const handleProgramFilter = (value: string) => {
    if (programDebounce) clearTimeout(programDebounce)
    setProgramDebounce(setTimeout(() => {
      setFilters(prev => ({ ...prev, program: value || undefined }))
    }, 300))
  }

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      const newStudent = await create_student(createForm)
      setStudents(prev => [newStudent, ...prev])
      setShowCreateModal(false)
      setCreateForm({
        first_name: '',
        last_name: '',
        email: '',
        phone: '',
        program: '',
        preferred_language: 'en'
      })
      setToast('Student created successfully')
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingStudent) return
    setSubmitting(true)
    try {
      const updatedStudent = await update_student(editingStudent.id, editForm)
      setStudents(prev => prev.map(s => s.id === updatedStudent.id ? updatedStudent : s))
      setShowEditModal(false)
      setEditingStudent(null)
      setEditForm({})
      setToast('Student updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleEdit = (student: StudentResponse) => {
    setEditingStudent(student)
    setEditForm({
      first_name: student.first_name,
      last_name: student.last_name,
      phone: student.phone,
      program: student.program,
      preferred_language: student.preferred_language,
      status: student.status
    })
    setShowEditModal(true)
  }

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString()
  }

  const renderStatus = (status: string) => {
    return (
      <span className={`status-badge status-${status}`}>
        {status.replace('_', ' ')}
      </span>
    )
  }

  const renderProgress = (progress: number) => {
    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <div className="progress-bar" style={{ width: '60px' }}>
          <div className="progress-fill" style={{ width: `${progress}%` }} />
        </div>
        <span style={{ fontSize: '0.75rem', color: 'var(--gray-600)' }}>
          {progress}%
        </span>
      </div>
    )
  }

  const columns: Column<StudentResponse>[] = [
    { key: 'student_id', header: 'Student ID' },
    { key: 'first_name', header: 'First Name' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'email', header: 'Email' },
    { key: 'program', header: 'Program' },
    { 
      key: 'status', 
      header: 'Status',
      render: (value) => renderStatus(String(value))
    },
    { 
      key: 'progress_percentage', 
      header: 'Progress',
      render: (value) => renderProgress(Number(value))
    },
    { 
      key: 'created_at', 
      header: 'Created',
      render: (value) => formatDate(String(value))
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button 
            className="btn btn-secondary btn-sm"
            onClick={() => handleEdit(row)}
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
        <h1 className="page-title">Students</h1>
        <p className="page-description">Manage student enrollment and onboarding</p>
      </div>

      {error && <div className="error">{error}</div>}

      <div className="filters">
        <div className="filters-row">
          <div className="filter-group">
            <label className="filter-label">Search</label>
            <input
              type="text"
              className="filter-input"
              placeholder="Search students..."
              onChange={(e) => handleSearch(e.target.value)}
            />
          </div>
          <div className="filter-group">
            <label className="filter-label">Status</label>
            <select
              className="filter-select"
              value={filters.status || ''}
              onChange={(e) => setFilters(prev => ({ 
                ...prev, 
                status: e.target.value ? e.target.value as any : undefined 
              }))}
            >
              <option value="">All Statuses</option>
              {STUDENT_STATUS_OPTIONS.map(status => (
                <option key={status} value={status}>{status.replace('_', ' ')}</option>
              ))}
            </select>
          </div>
          <div className="filter-group">
            <label className="filter-label">Program</label>
            <input
              type="text"
              className="filter-input"
              placeholder="Filter by program..."
              onChange={(e) => handleProgramFilter(e.target.value)}
            />
          </div>
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => loadStudents(filters)}
          >
            Refresh
          </button>
        </div>
      </div>

      <DataTable
        data={students}
        columns={columns}
        title="Students"
        loading={loading}
        actions={
          <button 
            className="btn btn-primary"
            onClick={() => setShowCreateModal(true)}
          >
            + Add Student
          </button>
        }
      />

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create Student</h2>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">First Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.first_name}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, first_name: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.last_name}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, last_name: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Email *</label>
                  <input
                    type="email"
                    className="form-input"
                    value={createForm.email}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, email: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input
                    type="tel"
                    className="form-input"
                    value={createForm.phone}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, phone: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Program *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.program}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, program: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Preferred Language</label>
                  <select
                    className="form-select"
                    value={createForm.preferred_language}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, preferred_language: e.target.value as any }))}
                  >
                    {PREFERRED_LANGUAGE_OPTIONS.map(lang => (
                      <option key={lang} value={lang}>{lang.toUpperCase()}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button 
                  type="button" 
                  className="btn btn-secondary"
                  onClick={() => setShowCreateModal(false)}
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="btn btn-primary"
                  disabled={submitting}
                >
                  {submitting ? 'Creating...' : 'Create Student'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && editingStudent && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Student</h2>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">First Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.first_name || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, first_name: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.last_name || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, last_name: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input
                    type="tel"
                    className="form-input"
                    value={editForm.phone || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, phone: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Program</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.program || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, program: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Preferred Language</label>
                  <select
                    className="form-select"
                    value={editForm.preferred_language || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, preferred_language: e.target.value as any }))}
                  >
                    <option value="">Select language</option>
                    {PREFERRED_LANGUAGE_OPTIONS.map(lang => (
                      <option key={lang} value={lang}>{lang.toUpperCase()}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-select"
                    value={editForm.status || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, status: e.target.value as any }))}
                  >
                    <option value="">Select status</option>
                    {STUDENT_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status.replace('_', ' ')}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button 
                  type="button" 
                  className="btn btn-secondary"
                  onClick={() => setShowEditModal(false)}
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="btn btn-primary"
                  disabled={submitting}
                >
                  {submitting ? 'Updating...' : 'Update Student'}
                </button>
              </div>
            </form>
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