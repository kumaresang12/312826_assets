import { useState, useEffect } from 'react'
import { get_students, create_student, update_student, delete_student } from '../api-client'
import DataTable from '../components/DataTable'
import type { StudentResponse, StudentCreateRequest, StudentUpdateRequest, StudentListParams } from '../types'
import { STUDENT_STATUS_OPTIONS, GENDER_OPTIONS } from '../types'
import type { Column } from '../components/DataTable'

export default function StudentsPage() {
  const [students, setStudents] = useState<StudentResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editingStudent, setEditingStudent] = useState<StudentResponse | null>(null)
  const [filters, setFilters] = useState<StudentListParams>({})
  const [createForm, setCreateForm] = useState<StudentCreateRequest>({
    student_number: '',
    first_name: '',
    last_name: '',
    grade_level: '',
    campus_id: '',
    middle_name: '',
    date_of_birth: '',
    gender: undefined,
    parent_email: '',
    parent_phone: '',
    emergency_contact: ''
  })
  const [editForm, setEditForm] = useState<StudentUpdateRequest>({})
  const [selectedStatuses, setSelectedStatuses] = useState<string[]>([])
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    loadStudents()
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const loadStudents = async () => {
    try {
      setLoading(true)
      const filtersWithStatus = { ...filters }
      if (selectedStatuses.length > 0) {
        filtersWithStatus.status = selectedStatuses
      }
      const data = await get_students(filtersWithStatus)
      setStudents(data.items)
      setError(null)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newStudent = await create_student(createForm)
      setStudents(prev => [newStudent, ...prev])
      setShowCreateModal(false)
      setCreateForm({
        student_number: '',
        first_name: '',
        last_name: '',
        grade_level: '',
        campus_id: '',
        middle_name: '',
        date_of_birth: '',
        gender: undefined,
        parent_email: '',
        parent_phone: '',
        emergency_contact: ''
      })
      setToast('Student created successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingStudent) return
    try {
      const updatedStudent = await update_student(editingStudent.id, editForm)
      setStudents(prev => prev.map(student => student.id === updatedStudent.id ? updatedStudent : student))
      setShowEditModal(false)
      setEditingStudent(null)
      setEditForm({})
      setToast('Student updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this student?')) return
    try {
      await delete_student(id)
      setStudents(prev => prev.filter(student => student.id !== id))
      setToast('Student deleted successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const openEditModal = (student: StudentResponse) => {
    setEditingStudent(student)
    setEditForm({
      first_name: student.first_name,
      last_name: student.last_name,
      middle_name: student.middle_name || '',
      grade_level: student.grade_level,
      date_of_birth: student.date_of_birth || '',
      gender: student.gender || undefined,
      status: student.status,
      parent_email: student.parent_email || '',
      parent_phone: student.parent_phone || '',
      emergency_contact: student.emergency_contact || ''
    })
    setShowEditModal(true)
  }

  const handleStatusFilter = (status: string) => {
    setSelectedStatuses(prev => 
      prev.includes(status)
        ? prev.filter(s => s !== status)
        : [...prev, status]
    )
  }

  const handleSearchChange = (value: string) => {
    if (debounce) clearTimeout(debounce)
    const timer = setTimeout(() => {
      setFilters(prev => ({ ...prev, search: value || undefined }))
    }, 300)
    setDebounce(timer)
  }

  useEffect(() => {
    setFilters(prev => ({ ...prev }))
    loadStudents()
  }, [selectedStatuses])

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'active':
        return <span className="badge badge-success">Active</span>
      case 'inactive':
        return <span className="badge badge-gray">Inactive</span>
      case 'transferred':
        return <span className="badge" style={{ background: '#e9d5ff', color: '#7c3aed' }}>Transferred</span>
      default:
        return <span className="badge badge-gray">{status}</span>
    }
  }

  const columns: Column<StudentResponse>[] = [
    { key: 'student_number', header: 'Student #' },
    { key: 'full_name', header: 'Name' },
    { key: 'grade_level', header: 'Grade' },
    { key: 'campus_name', header: 'Campus' },
    { 
      key: 'status', 
      header: 'Status',
      render: (value) => getStatusBadge(String(value))
    },
    { 
      key: 'attendance_rate', 
      header: 'Attendance Rate',
      render: (value) => `${Number(value).toFixed(1)}%`
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-sm btn-secondary" onClick={() => openEditModal(row)}>
            Edit
          </button>
          <button className="btn btn-sm btn-danger" onClick={() => handleDelete(row.id)}>
            Delete
          </button>
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Students</h1>
        <p className="page-subtitle">Manage student information and enrollment</p>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input
            type="text"
            className="input"
            placeholder="Search by name or student number..."
            onChange={(e) => handleSearchChange(e.target.value)}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Grade Level</label>
          <select
            className="select"
            value={filters.grade_level || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, grade_level: e.target.value || undefined }))}
          >
            <option value="">All Grades</option>
            {['K', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'].map(grade => (
              <option key={grade} value={grade}>{grade}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <div className="checkbox-group">
            {STUDENT_STATUS_OPTIONS.map(status => (
              <div key={status} className="checkbox-item">
                <input
                  type="checkbox"
                  className="checkbox"
                  checked={selectedStatuses.includes(status)}
                  onChange={() => handleStatusFilter(status)}
                />
                <label style={{ textTransform: 'capitalize' }}>{status}</label>
              </div>
            ))}
          </div>
        </div>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          + Add Student
        </button>
      </div>

      {error && (
        <div className="toast toast-error">
          <strong>Error:</strong> {error}
        </div>
      )}

      {toast && (
        <div className="toast toast-success">
          {toast}
        </div>
      )}

      <DataTable
        data={students}
        columns={columns}
        loading={loading}
        emptyMessage="No students found"
      />

      {showCreateModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Create New Student</h3>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Student Number *</label>
                  <input
                    className="form-input"
                    value={createForm.student_number}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, student_number: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">First Name *</label>
                  <input
                    className="form-input"
                    value={createForm.first_name}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, first_name: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name *</label>
                  <input
                    className="form-input"
                    value={createForm.last_name}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, last_name: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Grade Level *</label>
                  <select
                    className="form-input"
                    value={createForm.grade_level}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, grade_level: e.target.value }))}
                    required
                  >
                    <option value="">Select Grade</option>
                    {['K', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'].map(grade => (
                      <option key={grade} value={grade}>{grade}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Gender</label>
                  <select
                    className="form-input"
                    value={createForm.gender || ''}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, gender: e.target.value as any || undefined }))}
                  >
                    <option value="">Select Gender</option>
                    {GENDER_OPTIONS.map(gender => (
                      <option key={gender} value={gender}>{gender}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Parent Email</label>
                  <input
                    type="email"
                    className="form-input"
                    value={createForm.parent_email}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, parent_email: e.target.value }))}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create Student
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && editingStudent && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Edit Student</h3>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">First Name</label>
                  <input
                    className="form-input"
                    value={editForm.first_name || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, first_name: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name</label>
                  <input
                    className="form-input"
                    value={editForm.last_name || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, last_name: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Grade Level</label>
                  <select
                    className="form-input"
                    value={editForm.grade_level || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, grade_level: e.target.value }))}
                  >
                    <option value="">Select Grade</option>
                    {['K', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'].map(grade => (
                      <option key={grade} value={grade}>{grade}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-input"
                    value={editForm.status || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, status: e.target.value as any }))}
                  >
                    {STUDENT_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status} style={{ textTransform: 'capitalize' }}>
                        {status}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Parent Email</label>
                  <input
                    type="email"
                    className="form-input"
                    value={editForm.parent_email || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, parent_email: e.target.value }))}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update Student
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}