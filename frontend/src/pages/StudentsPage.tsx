import { useState, useEffect } from 'react'
import { get_students, create_student, update_student, delete_student } from '../api-client'
import DataTable, { Column } from '../components/DataTable'
import type { Student, StudentRequest, StudentsListParams } from '../types'
import { STUDENT_STATUS_OPTIONS } from '../types'

export default function StudentsPage() {
  const [students, setStudents] = useState<Student[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [filters, setFilters] = useState<StudentsListParams>({})
  const [showModal, setShowModal] = useState(false)
  const [editingStudent, setEditingStudent] = useState<Student | null>(null)
  const [form, setForm] = useState<StudentRequest>({
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    program: '',
    status: 'active',
    enrollment_date: new Date().toISOString().split('T')[0]
  })

  const loadStudents = async (params: StudentsListParams = {}) => {
    try {
      setLoading(true)
      const response = await get_students(params)
      setStudents(response.results)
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

  const handleFilterChange = (key: keyof StudentsListParams, value: string) => {
    setFilters(prev => ({
      ...prev,
      [key]: value || undefined,
      page: 1
    }))
  }

  const handleCreateStudent = () => {
    setEditingStudent(null)
    setForm({
      first_name: '',
      last_name: '',
      email: '',
      phone: '',
      program: '',
      status: 'active',
      enrollment_date: new Date().toISOString().split('T')[0]
    })
    setShowModal(true)
  }

  const handleEditStudent = (student: Student) => {
    setEditingStudent(student)
    setForm({
      first_name: student.first_name,
      last_name: student.last_name,
      email: student.email,
      phone: student.phone || '',
      program: student.program,
      status: student.status,
      enrollment_date: student.enrollment_date,
      graduation_date: student.graduation_date || undefined
    })
    setShowModal(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      if (editingStudent) {
        await update_student(editingStudent.id, form)
        setToast('Student updated successfully')
      } else {
        await create_student(form)
        setToast('Student created successfully')
      }
      setShowModal(false)
      loadStudents(filters)
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this student?')) return
    try {
      await delete_student(id)
      setToast('Student deleted successfully')
      loadStudents(filters)
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const columns: Column<Student>[] = [
    { key: 'student_number', header: 'Student #' },
    { key: 'first_name', header: 'First Name' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'email', header: 'Email' },
    { key: 'program', header: 'Program' },
    { 
      key: 'status', 
      header: 'Status',
      render: (value) => <span className={`badge badge-${value}`}>{String(value)}</span>
    },
    { key: 'enrollment_date', header: 'Enrollment Date' },
    { 
      key: 'attendance_rate', 
      header: 'Attendance Rate',
      render: (value) => `${((value as number) * 100).toFixed(1)}%`
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Students</h1>
        <p className="page-description">Manage student records and enrollment</p>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input
            type="text"
            className="input"
            placeholder="Search students..."
            value={filters.search || ''}
            onChange={(e) => handleFilterChange('search', e.target.value)}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="select"
            value={filters.status || ''}
            onChange={(e) => handleFilterChange('status', e.target.value)}
          >
            <option value="">All Statuses</option>
            {STUDENT_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Program</label>
          <input
            type="text"
            className="input"
            placeholder="Program name"
            value={filters.program || ''}
            onChange={(e) => handleFilterChange('program', e.target.value)}
          />
        </div>
        <button onClick={handleCreateStudent} className="btn btn-primary">
          Add Student
        </button>
      </div>

      {loading ? (
        <div className="loading-state">Loading students...</div>
      ) : error ? (
        <div className="error-message">Error: {error}</div>
      ) : (
        <DataTable data={students} columns={columns} onRowSelect={handleEditStudent} />
      )}

      {showModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">
                {editingStudent ? 'Edit Student' : 'Add Student'}
              </h3>
              <button onClick={() => setShowModal(false)} className="modal-close">×</button>
            </div>
            <form onSubmit={handleSubmit} className="modal-body">
              <div className="form-group">
                <label className="form-label">First Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.first_name}
                  onChange={(e) => setForm(prev => ({ ...prev, first_name: e.target.value }))}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Last Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.last_name}
                  onChange={(e) => setForm(prev => ({ ...prev, last_name: e.target.value }))}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Email</label>
                <input
                  type="email"
                  className="form-input"
                  value={form.email}
                  onChange={(e) => setForm(prev => ({ ...prev, email: e.target.value }))}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Phone</label>
                <input
                  type="tel"
                  className="form-input"
                  value={form.phone}
                  onChange={(e) => setForm(prev => ({ ...prev, phone: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Program</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.program}
                  onChange={(e) => setForm(prev => ({ ...prev, program: e.target.value }))}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select
                  className="form-input"
                  value={form.status}
                  onChange={(e) => setForm(prev => ({ ...prev, status: e.target.value as any }))}
                >
                  {STUDENT_STATUS_OPTIONS.map(status => (
                    <option key={status} value={status}>{status}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Enrollment Date</label>
                <input
                  type="date"
                  className="form-input"
                  value={form.enrollment_date}
                  onChange={(e) => setForm(prev => ({ ...prev, enrollment_date: e.target.value }))}
                  required
                />
              </div>
              <div className="form-actions">
                <button type="button" onClick={() => setShowModal(false)} className="btn btn-secondary">
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingStudent ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${error ? 'toast-error' : 'toast-success'}`}>
          {toast}
          <button onClick={() => setToast(null)} className="modal-close">×</button>
        </div>
      )}
    </div>
  )
}