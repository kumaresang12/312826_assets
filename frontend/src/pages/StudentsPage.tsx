import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { get_students, update_student } from '../api-client'
import DataTable from '../components/DataTable'
import type { Column } from '../components/DataTable'
import type { StudentResponse, StudentListParams, StudentUpdateRequest } from '../types'
import { ENROLLMENT_STATUS_OPTIONS } from '../types'

export default function StudentsPage() {
  const [students, setStudents] = useState<StudentResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filters, setFilters] = useState<StudentListParams>({})
  const [showEditModal, setShowEditModal] = useState(false)
  const [editingStudent, setEditingStudent] = useState<StudentResponse | null>(null)
  const [editForm, setEditForm] = useState<StudentUpdateRequest>({})
  const [toast, setToast] = useState<string | null>(null)
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null)
  
  const navigate = useNavigate()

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
      const response = await get_students(filters)
      setStudents(response.data)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleFilterChange = (key: keyof StudentListParams, value: string) => {
    if (debounce) clearTimeout(debounce)
    
    const newTimer = setTimeout(() => {
      setFilters(prev => ({ ...prev, [key]: value || undefined }))
    }, key === 'search' ? 300 : 0)
    
    setDebounce(newTimer)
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
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const handleStatusChange = async (student: StudentResponse, status: string) => {
    try {
      const updated = await update_student(student.id, { enrollment_status: status as any })
      setStudents(prev => prev.map(s => s.id === updated.id ? updated : s))
      setToast('Status updated')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const openEditModal = (student: StudentResponse) => {
    setEditingStudent(student)
    setEditForm({
      phone: student.phone,
      address: student.address,
      emergency_contact: student.emergency_contact,
      enrollment_status: student.enrollment_status,
      advisor_notes: student.advisor_notes
    })
    setShowEditModal(true)
  }

  const columns: Column<StudentResponse>[] = [
    { key: 'student_id', header: 'Student ID' },
    { key: 'first_name', header: 'First Name' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'email', header: 'Email' },
    { key: 'program', header: 'Program' },
    {
      key: 'enrollment_status',
      header: 'Status',
      render: (_, row) => (
        <select
          value={row.enrollment_status}
          onChange={(e) => handleStatusChange(row, e.target.value)}
          className={`status-pill status-${row.enrollment_status}`}
        >
          {ENROLLMENT_STATUS_OPTIONS.map(status => (
            <option key={status} value={status}>{status}</option>
          ))}
        </select>
      )
    },
    {
      key: 'enrollment_date',
      header: 'Enrolled',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    { key: 'credit_hours', header: 'Credits' },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="btn btn-sm btn-primary" onClick={() => navigate(`/students/${row.id}`)}>
            View Details
          </button>
          <button className="icon-btn" onClick={() => openEditModal(row)}>
            ✏️
          </button>
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Students</h1>
        <p className="page-description">Manage enrolled students and their information</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Enrolled Students</h2>
          <div className="actions">
            <button className="icon-btn" onClick={loadStudents}>
              🔄
            </button>
          </div>
        </div>

        <div className="controls">
          <div className="form-group">
            <label className="form-label">Program</label>
            <select
              className="form-select"
              value={filters.program || ''}
              onChange={(e) => handleFilterChange('program', e.target.value)}
            >
              <option value="">All Programs</option>
              <option value="Computer Science">Computer Science</option>
              <option value="Engineering">Engineering</option>
              <option value="Business">Business</option>
              <option value="Medicine">Medicine</option>
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Enrollment Status</label>
            <select
              className="form-select"
              value={filters.enrollment_status || ''}
              onChange={(e) => handleFilterChange('enrollment_status', e.target.value)}
            >
              <option value="">All</option>
              {ENROLLMENT_STATUS_OPTIONS.map(status => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Search</label>
            <input
              type="text"
              className="form-input"
              placeholder="Search by name or email..."
              value={filters.search || ''}
              onChange={(e) => handleFilterChange('search', e.target.value)}
            />
          </div>
        </div>

        {error && <div className="error">Error: {error}</div>}

        <DataTable
          data={students}
          columns={columns}
          loading={loading}
          emptyMessage="No students found"
        />
      </div>

      {showEditModal && editingStudent && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Edit Student</h3>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="form-grid">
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
                  <label className="form-label">Enrollment Status</label>
                  <select
                    className="form-select"
                    value={editForm.enrollment_status || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, enrollment_status: e.target.value as any }))}
                  >
                    {ENROLLMENT_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group form-grid-full">
                  <label className="form-label">Address</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.address || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, address: e.target.value }))}
                  />
                </div>
                <div className="form-group form-grid-full">
                  <label className="form-label">Emergency Contact</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.emergency_contact || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, emergency_contact: e.target.value }))}
                  />
                </div>
                <div className="form-group form-grid-full">
                  <label className="form-label">Advisor Notes</label>
                  <textarea
                    className="form-textarea"
                    value={editForm.advisor_notes || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, advisor_notes: e.target.value }))}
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

      {toast && (
        <div className="toast">
          {toast}
        </div>
      )}
    </div>
  )
}