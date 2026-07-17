import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { get_students, create_student, update_student, verify_student_email } from '../api-client'
import type { StudentResponse, StudentListParams, CreateStudentRequest, UpdateStudentRequest, StudentStatus } from '../types'
import { STUDENT_STATUS_OPTIONS, ENROLLMENT_STATUS_OPTIONS } from '../types'
import DataTable, { Column } from '../components/DataTable'

export default function StudentsPage() {
  const navigate = useNavigate()
  const [students, setStudents] = useState<StudentResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filters, setFilters] = useState<StudentListParams>({})
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editingStudent, setEditingStudent] = useState<StudentResponse | null>(null)
  const [createForm, setCreateForm] = useState<CreateStudentRequest>({
    first_name: '',
    last_name: '',
    email: '',
    password: '',
    phone: '',
    date_of_birth: '',
    address: '',
    emergency_contact_name: '',
    emergency_contact_phone: ''
  })
  const [editForm, setEditForm] = useState<UpdateStudentRequest | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [running, setRunning] = useState<string | null>(null)

  const loadData = async (params: StudentListParams = {}) => {
    try {
      setLoading(true)
      const data = await get_students(params)
      setStudents(data.items)
      setError(null)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData(filters)
  }, [filters])

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newStudent = await create_student(createForm)
      setStudents(prev => [newStudent, ...prev])
      setShowCreateModal(false)
      setCreateForm({
        first_name: '',
        last_name: '',
        email: '',
        password: '',
        phone: '',
        date_of_birth: '',
        address: '',
        emergency_contact_name: '',
        emergency_contact_phone: ''
      })
      setToast('Student created successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingStudent || !editForm) return
    try {
      const updatedStudent = await update_student(editingStudent.id, editForm)
      setStudents(prev => prev.map(s => s.id === editingStudent.id ? updatedStudent : s))
      setShowEditModal(false)
      setEditingStudent(null)
      setEditForm(null)
      setToast('Student updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleStatusUpdate = async (id: string, status: StudentStatus) => {
    try {
      const updatedStudent = await update_student(id, { status })
      setStudents(prev => prev.map(s => s.id === id ? updatedStudent : s))
      setToast('Status updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleVerifyEmail = async (id: string) => {
    setRunning(id)
    try {
      await verify_student_email(id)
      setToast('Verification email sent')
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setRunning(null)
    }
  }

  const openEditModal = (student: StudentResponse) => {
    setEditingStudent(student)
    setEditForm({
      first_name: student.first_name,
      last_name: student.last_name,
      phone: student.phone || '',
      date_of_birth: student.date_of_birth || '',
      address: student.address || '',
      emergency_contact_name: student.emergency_contact_name || '',
      emergency_contact_phone: student.emergency_contact_phone || '',
      learning_preferences: student.learning_preferences || {},
      accessibility_needs: student.accessibility_needs || {},
      status: student.status
    })
    setShowEditModal(true)
  }

  const columns: Column<StudentResponse>[] = [
    {
      key: 'student_number',
      header: 'Student #',
      render: (value) => <span className="monospace">{String(value)}</span>
    },
    { key: 'first_name', header: 'First Name' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'email', header: 'Email' },
    {
      key: 'status',
      header: 'Status',
      render: (value, row) => (
        <select
          className={`status-pill status-${value}`}
          value={String(value)}
          onChange={(e) => handleStatusUpdate(row.id, e.target.value as StudentStatus)}
        >
          {STUDENT_STATUS_OPTIONS.map(status => (
            <option key={status} value={status}>{status}</option>
          ))}
        </select>
      )
    },
    {
      key: 'enrollment_status',
      header: 'Enrollment',
      render: (value) => <span className={`status-pill status-${value}`}>{String(value)}</span>
    },
    {
      key: 'profile_completion_percentage',
      header: 'Profile',
      render: (value) => (
        <div>
          <div className="progress-bar">
            <div className="progress-fill" style={{ width: `${value}%` }}></div>
          </div>
          <div className="progress-text">{String(value)}%</div>
        </div>
      )
    },
    { key: 'created_at', header: 'Created', render: (value) => new Date(String(value)).toLocaleDateString() },
    {
      key: 'id',
      header: 'Actions',
      render: (value, row) => (
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button onClick={() => openEditModal(row)} className="icon-button">✏️</button>
          <button onClick={() => navigate(`/students/${value}`)} className="button button-secondary">Details</button>
          <button
            onClick={() => handleVerifyEmail(row.id)}
            disabled={running === row.id}
            className="button button-secondary"
          >
            {running === row.id ? 'Sending...' : 'Send Verification'}
          </button>
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Students</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button onClick={() => loadData(filters)} className="button button-secondary">🔄 Refresh</button>
          <button onClick={() => setShowCreateModal(true)} className="button button-primary">+ Add Student</button>
        </div>
      </div>

      <div className="filter-bar">
        <div className="form-group">
          <input
            type="text"
            placeholder="Search by name or email"
            className="form-input"
            value={filters.search || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value || undefined }))}
          />
        </div>
        <div className="form-group">
          <select
            className="form-select"
            value={filters.status || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value as StudentStatus || undefined }))}
          >
            <option value="">All Statuses</option>
            {STUDENT_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <select
            className="form-select"
            value={filters.enrollment_status || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, enrollment_status: e.target.value as any || undefined }))}
          >
            <option value="">All Enrollment Statuses</option>
            {ENROLLMENT_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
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
        data={students}
        columns={columns}
        loading={loading}
        emptyMessage="No students found"
      />

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add New Student</h2>
              <button onClick={() => setShowCreateModal(false)} className="modal-close">×</button>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="modal-body">
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">First Name *</label>
                    <input
                      type="text"
                      required
                      className="form-input"
                      value={createForm.first_name}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, first_name: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Last Name *</label>
                    <input
                      type="text"
                      required
                      className="form-input"
                      value={createForm.last_name}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, last_name: e.target.value }))}
                    />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Email *</label>
                    <input
                      type="email"
                      required
                      className="form-input"
                      value={createForm.email}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, email: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Password *</label>
                    <input
                      type="password"
                      required
                      className="form-input"
                      value={createForm.password}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, password: e.target.value }))}
                    />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Phone</label>
                    <input
                      type="tel"
                      className="form-input"
                      value={createForm.phone || ''}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, phone: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Date of Birth</label>
                    <input
                      type="date"
                      className="form-input"
                      value={createForm.date_of_birth || ''}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, date_of_birth: e.target.value }))}
                    />
                  </div>
                </div>
                <div className="form-group form-full">
                  <label className="form-label">Address</label>
                  <textarea
                    className="form-textarea"
                    value={createForm.address || ''}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, address: e.target.value }))}
                  />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Emergency Contact Name</label>
                    <input
                      type="text"
                      className="form-input"
                      value={createForm.emergency_contact_name || ''}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, emergency_contact_name: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Emergency Contact Phone</label>
                    <input
                      type="tel"
                      className="form-input"
                      value={createForm.emergency_contact_phone || ''}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, emergency_contact_phone: e.target.value }))}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" onClick={() => setShowCreateModal(false)} className="button button-secondary">Cancel</button>
                <button type="submit" className="button button-primary">Create Student</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && editForm && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Student</h2>
              <button onClick={() => setShowEditModal(false)} className="modal-close">×</button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">First Name</label>
                    <input
                      type="text"
                      className="form-input"
                      value={editForm.first_name || ''}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, first_name: e.target.value } : null)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Last Name</label>
                    <input
                      type="text"
                      className="form-input"
                      value={editForm.last_name || ''}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, last_name: e.target.value } : null)}
                    />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Phone</label>
                    <input
                      type="tel"
                      className="form-input"
                      value={editForm.phone || ''}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, phone: e.target.value } : null)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Date of Birth</label>
                    <input
                      type="date"
                      className="form-input"
                      value={editForm.date_of_birth || ''}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, date_of_birth: e.target.value } : null)}
                    />
                  </div>
                </div>
                <div className="form-group form-full">
                  <label className="form-label">Address</label>
                  <textarea
                    className="form-textarea"
                    value={editForm.address || ''}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, address: e.target.value } : null)}
                  />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Emergency Contact Name</label>
                    <input
                      type="text"
                      className="form-input"
                      value={editForm.emergency_contact_name || ''}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, emergency_contact_name: e.target.value } : null)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Emergency Contact Phone</label>
                    <input
                      type="tel"
                      className="form-input"
                      value={editForm.emergency_contact_phone || ''}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, emergency_contact_phone: e.target.value } : null)}
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-select"
                    value={editForm.status || ''}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, status: e.target.value as StudentStatus } : null)}
                  >
                    {STUDENT_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" onClick={() => setShowEditModal(false)} className="button button-secondary">Cancel</button>
                <button type="submit" className="button button-primary">Update Student</button>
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