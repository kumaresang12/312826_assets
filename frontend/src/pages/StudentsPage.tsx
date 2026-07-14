import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import DataTable, { Column } from '../components/DataTable'
import { get_students, create_student, update_student, advance_student_phase } from '../api-client'
import type { Student, StudentsListParams, CreateStudentRequest, UpdateStudentRequest, AdmissionDecision } from '../types'
import { PHASE_OPTIONS, STATUS_OPTIONS, ADMISSION_DECISION_OPTIONS } from '../types'

function StudentsPage() {
  const navigate = useNavigate()
  const [students, setStudents] = useState<Student[]>([])
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editingStudent, setEditingStudent] = useState<Student | null>(null)
  const [running, setRunning] = useState<string | null>(null)
  
  const [filters, setFilters] = useState<StudentsListParams>({
    page: 1,
    page_size: 20
  })
  
  const [createForm, setCreateForm] = useState<CreateStudentRequest>({
    first_name: '',
    last_name: '',
    email: ''
  })
  
  const [editForm, setEditForm] = useState<UpdateStudentRequest | null>(null)

  const loadStudents = async (params: StudentsListParams = filters) => {
    try {
      setLoading(true)
      const response = await get_students(params)
      setStudents(response.items)
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadStudents(filters)
  }, [filters])

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newStudent = await create_student(createForm)
      setStudents([newStudent, ...students])
      setShowCreateModal(false)
      setCreateForm({ first_name: '', last_name: '', email: '' })
      setToast('Student created successfully')
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingStudent || !editForm) return
    
    try {
      const updatedStudent = await update_student(editingStudent.id, editForm)
      setStudents(students.map(s => s.id === updatedStudent.id ? updatedStudent : s))
      setShowEditModal(false)
      setEditingStudent(null)
      setEditForm(null)
      setToast('Student updated successfully')
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const handleAdvancePhase = async (studentId: string, targetPhase: string) => {
    setRunning(studentId)
    try {
      const updatedStudent = await advance_student_phase(studentId, { target_phase: targetPhase })
      setStudents(students.map(s => s.id === updatedStudent.id ? updatedStudent : s))
      setToast('Phase advanced successfully')
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setRunning(null)
    }
  }

  const openEditModal = (student: Student) => {
    setEditingStudent(student)
    setEditForm({
      first_name: student.first_name,
      last_name: student.last_name,
      email: student.email,
      phone: student.phone || '',
      date_of_birth: student.date_of_birth || '',
      admission_decision: student.admission_decision || undefined,
      enrollment_deposit_amount: student.enrollment_deposit_amount || 0
    })
    setShowEditModal(true)
  }

  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case 'pending': return 'badge-gray'
      case 'in_progress': return 'badge-blue'
      case 'on_hold': return 'badge-red'
      case 'completed': return 'badge-green'
      case 'withdrawn': return 'badge-gray'
      default: return 'badge-gray'
    }
  }

  const getPhaseBadgeClass = (phase: string) => {
    switch (phase) {
      case 'application': return 'badge-gray'
      case 'financial': return 'badge-blue'
      case 'orientation': return 'badge-yellow'
      case 'provisioning': return 'badge-purple'
      case 'completed': return 'badge-green'
      default: return 'badge-gray'
    }
  }

  const columns: Column<Student>[] = [
    { key: 'student_number', header: 'Student #' },
    { key: 'first_name', header: 'First Name' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'email', header: 'Email' },
    {
      key: 'current_phase',
      header: 'Phase',
      render: (value, row) => (
        <select
          className={`badge ${getPhaseBadgeClass(String(value))}`}
          value={String(value)}
          onChange={(e) => handleAdvancePhase(row.id, e.target.value)}
          disabled={running === row.id}
          style={{ border: 'none', background: 'transparent', color: 'inherit' }}
        >
          {PHASE_OPTIONS.map(phase => (
            <option key={phase} value={phase}>{phase}</option>
          ))}
        </select>
      )
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => (
        <span className={`badge ${getStatusBadgeClass(String(value))}`}>
          {String(value)}
        </span>
      )
    },
    {
      key: 'enrollment_deposit_paid',
      header: 'Deposit Paid',
      render: (value) => value ? '✓' : '✗'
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
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button
            className="btn btn-sm btn-secondary"
            onClick={(e) => {
              e.stopPropagation()
              openEditModal(row)
            }}
          >
            Edit
          </button>
          <button
            className="btn btn-sm btn-primary"
            onClick={(e) => {
              e.stopPropagation()
              navigate(`/students/${row.id}`)
            }}
          >
            Details
          </button>
        </div>
      )
    }
  ]

  return (
    <>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input
            className="input"
            type="text"
            placeholder="Search by name or email"
            value={filters.search || ''}
            onChange={(e) => setFilters({ ...filters, search: e.target.value, page: 1 })}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Phase</label>
          <select
            className="select"
            value={filters.phase || ''}
            onChange={(e) => setFilters({ ...filters, phase: e.target.value as any, page: 1 })}
          >
            <option value="">All phases</option>
            {PHASE_OPTIONS.map(phase => (
              <option key={phase} value={phase}>{phase}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="select"
            value={filters.status || ''}
            onChange={(e) => setFilters({ ...filters, status: e.target.value as any, page: 1 })}
          >
            <option value="">All statuses</option>
            {STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
        <button
          className="btn btn-secondary"
          onClick={() => loadStudents(filters)}
        >
          Refresh
        </button>
        <button
          className="btn btn-primary"
          onClick={() => setShowCreateModal(true)}
        >
          + Add Student
        </button>
      </div>

      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Students</h3>
        </div>
        <div className="card-content">
          <DataTable
            data={students}
            columns={columns}
            loading={loading}
          />
        </div>
      </div>

      {showCreateModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Add New Student</h3>
              <button className="close-btn" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label required">First Name</label>
                    <input
                      className="input"
                      type="text"
                      required
                      value={createForm.first_name}
                      onChange={(e) => setCreateForm({ ...createForm, first_name: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Last Name</label>
                    <input
                      className="input"
                      type="text"
                      required
                      value={createForm.last_name}
                      onChange={(e) => setCreateForm({ ...createForm, last_name: e.target.value })}
                    />
                  </div>
                  <div className="form-group full-width">
                    <label className="form-label required">Email</label>
                    <input
                      className="input"
                      type="email"
                      required
                      value={createForm.email}
                      onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Phone</label>
                    <input
                      className="input"
                      type="tel"
                      value={createForm.phone || ''}
                      onChange={(e) => setCreateForm({ ...createForm, phone: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Date of Birth</label>
                    <input
                      className="input"
                      type="date"
                      value={createForm.date_of_birth || ''}
                      onChange={(e) => setCreateForm({ ...createForm, date_of_birth: e.target.value })}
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

      {showEditModal && editingStudent && editForm && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Edit Student</h3>
              <button className="close-btn" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">First Name</label>
                    <input
                      className="input"
                      type="text"
                      value={editForm.first_name || ''}
                      onChange={(e) => setEditForm({ ...editForm, first_name: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Last Name</label>
                    <input
                      className="input"
                      type="text"
                      value={editForm.last_name || ''}
                      onChange={(e) => setEditForm({ ...editForm, last_name: e.target.value })}
                    />
                  </div>
                  <div className="form-group full-width">
                    <label className="form-label">Email</label>
                    <input
                      className="input"
                      type="email"
                      value={editForm.email || ''}
                      onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Phone</label>
                    <input
                      className="input"
                      type="tel"
                      value={editForm.phone || ''}
                      onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Date of Birth</label>
                    <input
                      className="input"
                      type="date"
                      value={editForm.date_of_birth || ''}
                      onChange={(e) => setEditForm({ ...editForm, date_of_birth: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Admission Decision</label>
                    <select
                      className="select"
                      value={editForm.admission_decision || ''}
                      onChange={(e) => setEditForm({ ...editForm, admission_decision: e.target.value === '' ? undefined : e.target.value as AdmissionDecision })}
                    >
                      <option value="">Select decision</option>
                      {ADMISSION_DECISION_OPTIONS.map(decision => (
                        <option key={decision} value={decision}>{decision}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Enrollment Deposit Amount</label>
                    <input
                      className="input"
                      type="number"
                      min="0"
                      step="0.01"
                      value={editForm.enrollment_deposit_amount || ''}
                      onChange={(e) => setEditForm({ ...editForm, enrollment_deposit_amount: Number(e.target.value) })}
                    />
                  </div>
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
          <div>{toast}</div>
          <button onClick={() => setToast(null)} style={{ marginLeft: '1rem', background: 'none', border: 'none', cursor: 'pointer' }}>×</button>
        </div>
      )}
    </>
  )
}

export default StudentsPage