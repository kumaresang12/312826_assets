import { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { 
  get_students, 
  create_student, 
  update_student 
} from '../api-client'
import type { 
  StudentResponse, 
  StudentsListParams, 
  CreateStudentInput,
  StudentStatus,
  StudentRequest
} from '../types'
import { STUDENT_STATUS_OPTIONS } from '../types'

export default function StudentsPage() {
  const [students, setStudents] = useState<StudentResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [selectedStudent, setSelectedStudent] = useState<StudentResponse | null>(null)
  const [filters, setFilters] = useState<StudentsListParams>({})
  const [formData, setFormData] = useState<CreateStudentInput>({
    first_name: '',
    last_name: '',
    student_number: '',
    grade: '',
    school_id: '',
    status: 'active'
  })

  const loadStudents = async (params: StudentsListParams = {}) => {
    try {
      setLoading(true)
      const response = await get_students(params)
      setStudents(response.students)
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

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleFilterChange = (key: keyof StudentsListParams, value: string) => {
    setFilters(prev => ({
      ...prev,
      [key]: value || undefined
    }))
  }

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newStudent = await create_student(formData)
      setStudents(prev => [...prev, newStudent])
      setShowCreateModal(false)
      setFormData({
        first_name: '',
        last_name: '',
        student_number: '',
        grade: '',
        school_id: '',
        status: 'active'
      })
      setToast('Student created successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedStudent) return
    
    try {
      const updatedStudent = await update_student(selectedStudent.id, formData)
      setStudents(prev => 
        prev.map(s => s.id === selectedStudent.id ? updatedStudent : s)
      )
      setShowEditModal(false)
      setSelectedStudent(null)
      setToast('Student updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const openEditModal = (student: StudentResponse) => {
    setSelectedStudent(student)
    setFormData({
      first_name: student.first_name,
      last_name: student.last_name,
      student_number: student.student_number,
      grade: student.grade,
      school_id: student.school_id,
      email: student.email || undefined,
      phone: student.phone || undefined,
      emergency_contact_name: student.emergency_contact_name || undefined,
      emergency_contact_phone: student.emergency_contact_phone || undefined,
      emergency_contact_email: student.emergency_contact_email || undefined,
      status: student.status
    })
    setShowEditModal(true)
  }

  const handleStatusChange = async (student: StudentResponse, newStatus: StudentStatus) => {
    try {
      const requestData: StudentRequest = {
        first_name: student.first_name,
        last_name: student.last_name,
        student_number: student.student_number,
        grade: student.grade,
        school_id: student.school_id,
        email: student.email || undefined,
        phone: student.phone || undefined,
        emergency_contact_name: student.emergency_contact_name || undefined,
        emergency_contact_phone: student.emergency_contact_phone || undefined,
        emergency_contact_email: student.emergency_contact_email || undefined,
        status: newStatus
      }
      const updatedStudent = await update_student(student.id, requestData)
      setStudents(prev => 
        prev.map(s => s.id === student.id ? updatedStudent : s)
      )
      setToast('Status updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const columns: Column<StudentResponse>[] = [
    {
      key: 'student_number',
      header: 'Student #'
    },
    {
      key: 'first_name',
      header: 'First Name'
    },
    {
      key: 'last_name',
      header: 'Last Name'
    },
    {
      key: 'grade',
      header: 'Grade'
    },
    {
      key: 'status',
      header: 'Status',
      render: (_, row) => (
        <select
          value={row.status}
          onChange={(e) => handleStatusChange(row, e.target.value as StudentStatus)}
          className="form-select"
        >
          {STUDENT_STATUS_OPTIONS.map(status => (
            <option key={status} value={status}>{status}</option>
          ))}
        </select>
      )
    },
    {
      key: 'emergency_contact_phone',
      header: 'Emergency Contact',
      render: (value) => value ? (
        <a href={`tel:${value}`}>{value}</a>
      ) : null
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button
            onClick={() => openEditModal(row)}
            className="btn btn-sm btn-secondary"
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
        <p className="page-subtitle">Manage student records and information</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Student Management</h2>
          <button 
            onClick={() => setShowCreateModal(true)}
            className="btn btn-primary"
          >
            + Add Student
          </button>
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
            <label className="form-label">Grade</label>
            <input
              type="text"
              className="form-input"
              placeholder="Grade"
              value={filters.grade || ''}
              onChange={(e) => handleFilterChange('grade', e.target.value)}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Status</label>
            <select
              className="form-select"
              value={filters.status || ''}
              onChange={(e) => handleFilterChange('status', e.target.value)}
            >
              <option value="">All Statuses</option>
              {STUDENT_STATUS_OPTIONS.map(status => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </div>
        </div>

        <DataTable
          data={students}
          columns={columns}
          loading={loading}
          error={error}
          emptyMessage="No students found"
        />
      </div>

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Add New Student</h3>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">First Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    required
                    value={formData.first_name}
                    onChange={(e) => setFormData(prev => ({...prev, first_name: e.target.value}))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    required
                    value={formData.last_name}
                    onChange={(e) => setFormData(prev => ({...prev, last_name: e.target.value}))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Student Number *</label>
                  <input
                    type="text"
                    className="form-input"
                    required
                    value={formData.student_number}
                    onChange={(e) => setFormData(prev => ({...prev, student_number: e.target.value}))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Grade *</label>
                  <input
                    type="text"
                    className="form-input"
                    required
                    value={formData.grade}
                    onChange={(e) => setFormData(prev => ({...prev, grade: e.target.value}))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">School ID *</label>
                  <input
                    type="text"
                    className="form-input"
                    required
                    value={formData.school_id}
                    onChange={(e) => setFormData(prev => ({...prev, school_id: e.target.value}))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input
                    type="email"
                    className="form-input"
                    value={formData.email || ''}
                    onChange={(e) => setFormData(prev => ({...prev, email: e.target.value || undefined}))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input
                    type="tel"
                    className="form-input"
                    value={formData.phone || ''}
                    onChange={(e) => setFormData(prev => ({...prev, phone: e.target.value || undefined}))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Emergency Contact Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.emergency_contact_name || ''}
                    onChange={(e) => setFormData(prev => ({...prev, emergency_contact_name: e.target.value || undefined}))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Emergency Contact Phone</label>
                  <input
                    type="tel"
                    className="form-input"
                    value={formData.emergency_contact_phone || ''}
                    onChange={(e) => setFormData(prev => ({...prev, emergency_contact_phone: e.target.value || undefined}))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Emergency Contact Email</label>
                  <input
                    type="email"
                    className="form-input"
                    value={formData.emergency_contact_email || ''}
                    onChange={(e) => setFormData(prev => ({...prev, emergency_contact_email: e.target.value || undefined}))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-select"
                    value={formData.status || 'active'}
                    onChange={(e) => setFormData(prev => ({...prev, status: e.target.value as StudentStatus}))}
                  >
                    {STUDENT_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="btn btn-secondary"
                >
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

      {showEditModal && selectedStudent && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Student</h3>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">First Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    required
                    value={formData.first_name}
                    onChange={(e) => setFormData(prev => ({...prev, first_name: e.target.value}))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    required
                    value={formData.last_name}
                    onChange={(e) => setFormData(prev => ({...prev, last_name: e.target.value}))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Student Number *</label>
                  <input
                    type="text"
                    className="form-input"
                    required
                    value={formData.student_number}
                    onChange={(e) => setFormData(prev => ({...prev, student_number: e.target.value}))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Grade *</label>
                  <input
                    type="text"
                    className="form-input"
                    required
                    value={formData.grade}
                    onChange={(e) => setFormData(prev => ({...prev, grade: e.target.value}))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">School ID *</label>
                  <input
                    type="text"
                    className="form-input"
                    required
                    value={formData.school_id}
                    onChange={(e) => setFormData(prev => ({...prev, school_id: e.target.value}))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input
                    type="email"
                    className="form-input"
                    value={formData.email || ''}
                    onChange={(e) => setFormData(prev => ({...prev, email: e.target.value || undefined}))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input
                    type="tel"
                    className="form-input"
                    value={formData.phone || ''}
                    onChange={(e) => setFormData(prev => ({...prev, phone: e.target.value || undefined}))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Emergency Contact Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.emergency_contact_name || ''}
                    onChange={(e) => setFormData(prev => ({...prev, emergency_contact_name: e.target.value || undefined}))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Emergency Contact Phone</label>
                  <input
                    type="tel"
                    className="form-input"
                    value={formData.emergency_contact_phone || ''}
                    onChange={(e) => setFormData(prev => ({...prev, emergency_contact_phone: e.target.value || undefined}))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Emergency Contact Email</label>
                  <input
                    type="email"
                    className="form-input"
                    value={formData.emergency_contact_email || ''}
                    onChange={(e) => setFormData(prev => ({...prev, emergency_contact_email: e.target.value || undefined}))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-select"
                    value={formData.status || 'active'}
                    onChange={(e) => setFormData(prev => ({...prev, status: e.target.value as StudentStatus}))}
                  >
                    {STUDENT_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  className="btn btn-secondary"
                >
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
        <div className={`toast ${toast.includes('success') ? 'success' : 'error'}`}>
          {toast}
        </div>
      )}
    </div>
  )
}