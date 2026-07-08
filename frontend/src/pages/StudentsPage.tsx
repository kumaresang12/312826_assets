import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { get_admin_students, update_admin_student, admin_reset_student_password } from '../api-client'
import DataTable from '../components/DataTable'
import type { Student, StudentsList, AdminStudentsParams, UpdateStudentRequest, EnrollmentStatus } from '../types'
import type { Column } from '../components/DataTable'
import { ENROLLMENT_STATUS_OPTIONS } from '../types'

export default function StudentsPage() {
  const navigate = useNavigate()
  const [students, setStudents] = useState<StudentsList | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [editingStudent, setEditingStudent] = useState<Student | null>(null)
  const [editForm, setEditForm] = useState<UpdateStudentRequest>({})
  const [updating, setUpdating] = useState(false)
  const [resettingPassword, setResettingPassword] = useState<string | null>(null)
  
  const [filters, setFilters] = useState<AdminStudentsParams>({
    search: '',
    department: '',
    status: undefined,
    page: 1,
    page_size: 20
  })

  useEffect(() => {
    const loadStudents = async () => {
      try {
        setLoading(true)
        const data = await get_admin_students(filters)
        setStudents(data)
      } catch (err) {
        setError((err as Error).message)
      } finally {
        setLoading(false)
      }
    }
    loadStudents()
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleFilterChange = (key: keyof AdminStudentsParams, value: string | number | undefined) => {
    setFilters(prev => ({
      ...prev,
      [key]: value,
      page: key === 'page' ? Number(value) : 1
    }))
  }

  const handleEdit = (student: Student) => {
    setEditingStudent(student)
    setEditForm({
      name: student.name,
      email: student.email,
      department: student.department,
      program: student.program,
      enrollment_status: student.enrollment_status,
      phone: student.phone,
      address: student.address
    })
  }

  const handleUpdateStudent = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingStudent) return

    try {
      setUpdating(true)
      const updatedStudent = await update_admin_student(editingStudent.id, editForm)
      
      setStudents(prev => prev ? {
        ...prev,
        items: prev.items.map(s => s.id === updatedStudent.id ? updatedStudent : s)
      } : null)
      
      setEditingStudent(null)
      setToast('Student updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setUpdating(false)
    }
  }

  const handleResetPassword = async (student: Student) => {
    if (!window.confirm(`Reset password for ${student.name}?`)) return

    try {
      setResettingPassword(student.id)
      const response = await admin_reset_student_password(student.id)
      setToast(`Password reset. Temporary password: ${response.temporary_password}`)
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setResettingPassword(null)
    }
  }

  const handleViewDetails = (student: Student) => {
    navigate(`/admin/students/${student.id}`)
  }

  const exportToCSV = () => {
    if (!students?.items.length) return
    
    const headers = ['Student ID', 'Name', 'Email', 'Department', 'Program', 'Status', 'Enrollment Date']
    const csvContent = [
      headers.join(','),
      ...students.items.map(student => [
        student.student_id,
        student.name,
        student.email,
        student.department,
        student.program,
        student.enrollment_status,
        student.enrollment_date || ''
      ].join(','))
    ].join('\n')

    const blob = new Blob([csvContent], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `students_${new Date().toISOString().split('T')[0]}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  const refreshData = () => {
    handleFilterChange('page', filters.page || 1)
  }

  const columns: Column<Student>[] = [
    { key: 'student_id', header: 'Student ID' },
    { key: 'name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'department', header: 'Department' },
    { key: 'program', header: 'Program' },
    {
      key: 'enrollment_status',
      header: 'Status',
      render: (value) => (
        <span className={`badge status-${value}`}>
          {String(value)}
        </span>
      )
    },
    {
      key: 'enrollment_date',
      header: 'Enrollment Date',
      render: (value) => value ? new Date(String(value)).toLocaleDateString() : 'N/A'
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, student) => (
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button 
            className="btn btn-secondary" 
            style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem' }}
            onClick={() => handleViewDetails(student)}
          >
            Details
          </button>
          <button 
            className="btn btn-primary" 
            style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem' }}
            onClick={() => handleEdit(student)}
          >
            Edit
          </button>
          <button 
            className="btn btn-warning" 
            style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem' }}
            onClick={() => handleResetPassword(student)}
            disabled={resettingPassword === student.id}
          >
            {resettingPassword === student.id ? 'Resetting...' : 'Reset Password'}
          </button>
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Students Management</h1>
      </div>

      <div className="filters">
        <div className="form-group">
          <label className="form-label">Search</label>
          <input
            type="text"
            className="form-input"
            placeholder="Name, email, or student ID"
            value={filters.search || ''}
            onChange={(e) => handleFilterChange('search', e.target.value)}
          />
        </div>

        <div className="form-group">
          <label className="form-label">Department</label>
          <select
            className="form-select"
            value={filters.department || ''}
            onChange={(e) => handleFilterChange('department', e.target.value)}
          >
            <option value="">All Departments</option>
            <option value="Computer Science">Computer Science</option>
            <option value="Mathematics">Mathematics</option>
            <option value="Engineering">Engineering</option>
            <option value="Business">Business</option>
          </select>
        </div>

        <div className="form-group">
          <label className="form-label">Status</label>
          <select
            className="form-select"
            value={filters.status || ''}
            onChange={(e) => handleFilterChange('status', e.target.value || undefined)}
          >
            <option value="">All Status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>

        <button className="btn btn-secondary" onClick={refreshData}>
          Refresh
        </button>

        <button className="btn btn-secondary" onClick={exportToCSV}>
          Export CSV
        </button>
      </div>

      <DataTable
        data={students?.items || []}
        columns={columns}
        loading={loading}
        emptyMessage="No students found."
      />

      {students && students.total_pages && students.total_pages > 1 && (
        <div className="pagination">
          <button 
            onClick={() => handleFilterChange('page', Math.max(1, (filters.page || 1) - 1))}
            disabled={filters.page === 1}
          >
            Previous
          </button>
          
          <span>Page {filters.page} of {students.total_pages}</span>
          
          <button 
            onClick={() => handleFilterChange('page', Math.min(students.total_pages || 1, (filters.page || 1) + 1))}
            disabled={filters.page === students.total_pages}
          >
            Next
          </button>
        </div>
      )}

      {editingStudent && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Edit Student</h2>
              <button 
                className="modal-close"
                onClick={() => setEditingStudent(null)}
              >
                ×
              </button>
            </div>

            <form onSubmit={handleUpdateStudent}>
              <div className="form-group">
                <label className="form-label">Name *</label>
                <input
                  type="text"
                  className="form-input"
                  value={editForm.name || ''}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Email *</label>
                <input
                  type="email"
                  className="form-input"
                  value={editForm.email || ''}
                  onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Department *</label>
                <input
                  type="text"
                  className="form-input"
                  value={editForm.department || ''}
                  onChange={(e) => setEditForm({ ...editForm, department: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Program *</label>
                <input
                  type="text"
                  className="form-input"
                  value={editForm.program || ''}
                  onChange={(e) => setEditForm({ ...editForm, program: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Enrollment Status *</label>
                <select
                  className="form-select"
                  value={editForm.enrollment_status || ''}
                  onChange={(e) => setEditForm({ ...editForm, enrollment_status: e.target.value as EnrollmentStatus })}
                  required
                >
                  {ENROLLMENT_STATUS_OPTIONS.map(status => (
                    <option key={status} value={status}>{status}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Phone</label>
                <input
                  type="text"
                  className="form-input"
                  value={editForm.phone || ''}
                  onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Address</label>
                <textarea
                  className="form-textarea"
                  rows={3}
                  value={editForm.address || ''}
                  onChange={(e) => setEditForm({ ...editForm, address: e.target.value })}
                />
              </div>

              <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
                <button 
                  type="button" 
                  className="btn btn-secondary"
                  onClick={() => setEditingStudent(null)}
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="btn btn-primary"
                  disabled={updating}
                >
                  {updating ? 'Updating...' : 'Update Student'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${error ? 'error' : ''}`}>
          {toast}
        </div>
      )}

      {error && (
        <div className="card">
          <p style={{ color: 'var(--color-danger)' }}>Error: {error}</p>
        </div>
      )}
    </div>
  )
}