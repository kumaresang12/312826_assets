import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import DataTable from '../components/DataTable'
import { get_students, create_student, update_student } from '../api-client'
import type { StudentResponse, StudentRequest, StudentListParams, StudentStatus } from '../types'
import { STUDENT_STATUS_OPTIONS } from '../types'

export default function StudentsPage() {
  const [students, setStudents] = useState<StudentResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [editingStudent, setEditingStudent] = useState<StudentResponse | null>(null)
  const [filters, setFilters] = useState<StudentListParams>({})
  const [searchParams, setSearchParams] = useSearchParams()
  const navigate = useNavigate()

  const [createForm, setCreateForm] = useState<StudentRequest>({
    email: '',
    first_name: '',
    last_name: '',
    phone: '',
    enrollment_term: '',
    program: '',
    student_id_number: ''
  })

  const [editForm, setEditForm] = useState<StudentRequest>({
    email: '',
    first_name: '',
    last_name: '',
    phone: '',
    enrollment_term: '',
    program: '',
    student_id_number: ''
  })

  const loadStudents = async (params: StudentListParams = {}) => {
    try {
      setLoading(true)
      const data = await get_students(params)
      setStudents(data.students)
      setError(null)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    const initialFilters: StudentListParams = {}
    const status = searchParams.get('status')
    if (status && STUDENT_STATUS_OPTIONS.includes(status as StudentStatus)) {
      initialFilters.status = status as StudentStatus
    }
    setFilters(initialFilters)
    loadStudents(initialFilters)
  }, [searchParams])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleFilterChange = (key: keyof StudentListParams, value: string) => {
    const newFilters = { ...filters, [key]: value || undefined }
    setFilters(newFilters)
    loadStudents(newFilters)
  }

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newStudent = await create_student(createForm)
      setStudents([newStudent, ...students])
      setShowCreateModal(false)
      setCreateForm({
        email: '',
        first_name: '',
        last_name: '',
        phone: '',
        enrollment_term: '',
        program: '',
        student_id_number: ''
      })
      setToast('Student created successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingStudent) return
    try {
      const updatedStudent = await update_student(editingStudent.id, editForm)
      setStudents(students.map(s => s.id === editingStudent.id ? updatedStudent : s))
      setEditingStudent(null)
      setToast('Student updated successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const openEditModal = (student: StudentResponse) => {
    setEditingStudent(student)
    setEditForm({
      email: student.email,
      first_name: student.first_name,
      last_name: student.last_name,
      phone: student.phone || '',
      enrollment_term: student.enrollment_term,
      program: student.program || '',
      student_id_number: student.student_id_number || ''
    })
  }

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString()
  }

  const columns = [
    { key: 'student_id_number' as keyof StudentResponse, header: 'Student ID' },
    { key: 'first_name' as keyof StudentResponse, header: 'First Name' },
    { key: 'last_name' as keyof StudentResponse, header: 'Last Name' },
    { key: 'email' as keyof StudentResponse, header: 'Email' },
    { key: 'enrollment_term' as keyof StudentResponse, header: 'Enrollment Term' },
    { key: 'program' as keyof StudentResponse, header: 'Program' },
    {
      key: 'status' as keyof StudentResponse,
      header: 'Status',
      render: (value: StudentResponse[keyof StudentResponse], row: StudentResponse) => (
        <span className={`status-pill status-${value}`}>
          {String(value)}
        </span>
      )
    },
    {
      key: 'progress_percentage' as keyof StudentResponse,
      header: 'Progress',
      render: (value: StudentResponse[keyof StudentResponse]) => (
        <div>
          <div className="progress-bar">
            <div className="progress-fill" style={{ width: `${value}%` }} />
          </div>
          <span>{value}%</span>
        </div>
      )
    },
    {
      key: 'created_at' as keyof StudentResponse,
      header: 'Created',
      render: (value: StudentResponse[keyof StudentResponse]) => formatDate(String(value))
    },
    {
      key: 'id' as keyof StudentResponse,
      header: 'Actions',
      render: (value: StudentResponse[keyof StudentResponse], row: StudentResponse) => (
        <div className="table-actions">
          <button className="btn btn-sm btn-secondary" onClick={() => openEditModal(row)}>
            Edit
          </button>
          <button className="btn btn-sm btn-primary" onClick={() => navigate(`/students/${row.id}`)}>
            View Details
          </button>
        </div>
      )
    }
  ]

  return (
    <div>
      {toast && <div className="toast">{toast}</div>}
      
      <div className="page-header">
        <h1 className="page-title">Students</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-secondary" onClick={() => loadStudents(filters)}>
            Refresh
          </button>
          <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
            + Add Student
          </button>
        </div>
      </div>

      <div className="filters">
        <div className="form-group">
          <label className="form-label">Search</label>
          <input
            type="text"
            className="form-input"
            placeholder="Search students..."
            value={filters.search || ''}
            onChange={(e) => handleFilterChange('search', e.target.value)}
          />
        </div>
        <div className="form-group">
          <label className="form-label">Status</label>
          <select
            className="form-select"
            value={filters.status || ''}
            onChange={(e) => handleFilterChange('status', e.target.value)}
          >
            <option value="">All</option>
            {STUDENT_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Enrollment Term</label>
          <input
            type="text"
            className="form-input"
            placeholder="e.g., Fall 2024"
            value={filters.enrollment_term || ''}
            onChange={(e) => handleFilterChange('enrollment_term', e.target.value)}
          />
        </div>
      </div>

      {error && (
        <div className="card">
          <div className="card-body">Error: {error}</div>
        </div>
      )}

      <DataTable
        data={students}
        columns={columns}
        loading={loading}
        emptyMessage="No students found."
      />

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add New Student</h2>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Email *</label>
                    <input
                      type="email"
                      className="form-input"
                      required
                      value={createForm.email}
                      onChange={(e) => setCreateForm({...createForm, email: e.target.value})}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">First Name *</label>
                    <input
                      type="text"
                      className="form-input"
                      required
                      value={createForm.first_name}
                      onChange={(e) => setCreateForm({...createForm, first_name: e.target.value})}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Last Name *</label>
                    <input
                      type="text"
                      className="form-input"
                      required
                      value={createForm.last_name}
                      onChange={(e) => setCreateForm({...createForm, last_name: e.target.value})}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Phone</label>
                    <input
                      type="text"
                      className="form-input"
                      value={createForm.phone}
                      onChange={(e) => setCreateForm({...createForm, phone: e.target.value})}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Enrollment Term *</label>
                    <input
                      type="text"
                      className="form-input"
                      required
                      placeholder="e.g., Fall 2024"
                      value={createForm.enrollment_term}
                      onChange={(e) => setCreateForm({...createForm, enrollment_term: e.target.value})}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Program</label>
                    <input
                      type="text"
                      className="form-input"
                      value={createForm.program}
                      onChange={(e) => setCreateForm({...createForm, program: e.target.value})}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Student ID Number</label>
                    <input
                      type="text"
                      className="form-input"
                      value={createForm.student_id_number}
                      onChange={(e) => setCreateForm({...createForm, student_id_number: e.target.value})}
                    />
                  </div>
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

      {editingStudent && (
        <div className="modal-overlay" onClick={() => setEditingStudent(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Student</h2>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Email *</label>
                    <input
                      type="email"
                      className="form-input"
                      required
                      value={editForm.email}
                      onChange={(e) => setEditForm({...editForm, email: e.target.value})}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">First Name *</label>
                    <input
                      type="text"
                      className="form-input"
                      required
                      value={editForm.first_name}
                      onChange={(e) => setEditForm({...editForm, first_name: e.target.value})}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Last Name *</label>
                    <input
                      type="text"
                      className="form-input"
                      required
                      value={editForm.last_name}
                      onChange={(e) => setEditForm({...editForm, last_name: e.target.value})}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Phone</label>
                    <input
                      type="text"
                      className="form-input"
                      value={editForm.phone}
                      onChange={(e) => setEditForm({...editForm, phone: e.target.value})}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Enrollment Term *</label>
                    <input
                      type="text"
                      className="form-input"
                      required
                      value={editForm.enrollment_term}
                      onChange={(e) => setEditForm({...editForm, enrollment_term: e.target.value})}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Program</label>
                    <input
                      type="text"
                      className="form-input"
                      value={editForm.program}
                      onChange={(e) => setEditForm({...editForm, program: e.target.value})}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Student ID Number</label>
                    <input
                      type="text"
                      className="form-input"
                      value={editForm.student_id_number}
                      onChange={(e) => setEditForm({...editForm, student_id_number: e.target.value})}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setEditingStudent(null)}>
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