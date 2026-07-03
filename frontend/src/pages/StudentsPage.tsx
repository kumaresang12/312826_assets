import { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { get_students, create_student, update_student, delete_student } from '../api-client'
import type { StudentResponse, StudentRequest, StudentsListParams } from '../types'
import { STUDENT_STATUS_OPTIONS } from '../types'

export default function StudentsPage() {
  const [students, setStudents] = useState<StudentResponse[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [editingStudent, setEditingStudent] = useState<StudentResponse | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [filters, setFilters] = useState<StudentsListParams>({
    page: 1,
    page_size: 20
  })
  const [total, setTotal] = useState(0)
  const [form, setForm] = useState<StudentRequest>({
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    date_of_birth: '',
    address: '',
    program: '',
    status: 'pending'
  })

  useEffect(() => {
    loadStudents()
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 5000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const loadStudents = async () => {
    setLoading(true)
    setError(null)
    try {
      const response = await get_students(filters)
      setStudents(response.students)
      setTotal(response.total)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleCreateStudent = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      const newStudent = await create_student(form)
      setStudents([newStudent, ...students])
      setShowCreateModal(false)
      setForm({
        first_name: '',
        last_name: '',
        email: '',
        phone: '',
        date_of_birth: '',
        address: '',
        program: '',
        status: 'pending'
      })
      setToast('Student created successfully')
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleUpdateStudent = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingStudent) return
    setSubmitting(true)
    try {
      const updatedStudent = await update_student(editingStudent.id, form)
      setStudents(students.map(s => s.id === editingStudent.id ? updatedStudent : s))
      setEditingStudent(null)
      setToast('Student updated successfully')
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleDeleteStudent = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this student?')) return
    try {
      await delete_student(id)
      setStudents(students.filter(s => s.id !== id))
      setToast('Student deleted successfully')
    } catch (err) {
      setError((err as Error).message)
    }
  }

  const openEditModal = (student: StudentResponse) => {
    setEditingStudent(student)
    setForm({
      first_name: student.first_name,
      last_name: student.last_name,
      email: student.email,
      phone: student.phone || '',
      date_of_birth: student.date_of_birth || '',
      address: student.address || '',
      program: student.program || '',
      status: student.status
    })
  }

  const closeModal = () => {
    setShowCreateModal(false)
    setEditingStudent(null)
    setForm({
      first_name: '',
      last_name: '',
      email: '',
      phone: '',
      date_of_birth: '',
      address: '',
      program: '',
      status: 'pending'
    })
  }

  const formatProgress = (progress: number) => {
    const className = progress <= 30 ? 'progress-low' : progress <= 70 ? 'progress-medium' : 'progress-high'
    return (
      <div className="progress-bar">
        <div className={`progress-fill ${className}`} style={{ width: `${progress}%` }}></div>
      </div>
    )
  }

  const columns: Column<StudentResponse>[] = [
    {
      key: 'student_id',
      header: 'Student ID',
      render: (value) => <span className="student-id">{value}</span>
    },
    { key: 'first_name', header: 'First Name' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'email', header: 'Email' },
    { key: 'program', header: 'Program' },
    {
      key: 'status',
      header: 'Status',
      render: (value) => <span className={`status-pill status-${value}`}>{value}</span>
    },
    {
      key: 'progress',
      header: 'Progress',
      render: (value) => formatProgress(Number(value))
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button
            className="button button-sm button-secondary"
            onClick={() => openEditModal(row)}
          >
            Edit
          </button>
          <button
            className="button button-sm button-danger"
            onClick={() => handleDeleteStudent(row.id)}
          >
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
        <p className="page-subtitle">Manage student registrations and information</p>
      </div>

      {error && (
        <div className="error">{error}</div>
      )}

      <div className="filters">
        <input
          type="text"
          placeholder="Search students..."
          className="input"
          value={filters.search || ''}
          onChange={(e) => setFilters({ ...filters, search: e.target.value, page: 1 })}
        />
        <select
          className="select"
          value={filters.status || ''}
          onChange={(e) => setFilters({ ...filters, status: e.target.value || undefined, page: 1 })}
        >
          <option value="">All Status</option>
          {STUDENT_STATUS_OPTIONS.map(status => (
            <option key={status} value={status}>{status}</option>
          ))}
        </select>
        <button
          className="button button-primary"
          onClick={() => setShowCreateModal(true)}
        >
          + Add Student
        </button>
      </div>

      <div className="card">
        <DataTable
          data={students}
          columns={columns}
          loading={loading}
          emptyMessage="No students found"
        />
      </div>

      {(showCreateModal || editingStudent) && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">
                {editingStudent ? 'Edit Student' : 'Add Student'}
              </h3>
              <button className="modal-close" onClick={closeModal}>×</button>
            </div>
            <form onSubmit={editingStudent ? handleUpdateStudent : handleCreateStudent}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">First Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.first_name}
                    onChange={(e) => setForm({ ...form, first_name: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label required">Last Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.last_name}
                    onChange={(e) => setForm({ ...form, last_name: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label required">Email</label>
                  <input
                    type="email"
                    className="form-input"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input
                    type="tel"
                    className="form-input"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Date of Birth</label>
                  <input
                    type="date"
                    className="form-input"
                    value={form.date_of_birth}
                    onChange={(e) => setForm({ ...form, date_of_birth: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Address</label>
                  <textarea
                    className="form-textarea"
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Program</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.program}
                    onChange={(e) => setForm({ ...form, program: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-select"
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value as any })}
                  >
                    {STUDENT_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="button button-secondary" onClick={closeModal}>
                  Cancel
                </button>
                <button type="submit" className="button button-primary" disabled={submitting}>
                  {submitting ? 'Saving...' : editingStudent ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast toast-success">
          {toast}
        </div>
      )}
    </div>
  )
}