import { useState, useEffect } from 'react'
import { get_students, create_student, update_student, get_programs } from '../api-client'
import DataTable from '../components/DataTable'
import type { Column } from '../components/DataTable'
import type { StudentResponse, StudentCreateRequest, StudentUpdateRequest, StudentListParams, ProgramResponse } from '../types'
import { PROGRAM_TYPE_OPTIONS, STUDENT_STATUS_OPTIONS, GENDER_IDENTITY_OPTIONS } from '../types'

export default function StudentsPage() {
  const [students, setStudents] = useState<StudentResponse[]>([])
  const [programs, setPrograms] = useState<ProgramResponse[]>([])
  const [filters, setFilters] = useState<StudentListParams>({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editingStudent, setEditingStudent] = useState<StudentResponse | null>(null)
  const [createForm, setCreateForm] = useState<StudentCreateRequest>({
    email: '',
    legal_name: '',
    date_of_birth: '',
    program_id: ''
  })
  const [editForm, setEditForm] = useState<StudentUpdateRequest>({})
  const [toast, setToast] = useState<string | null>(null)
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null)

  const loadData = async (params: StudentListParams = {}) => {
    try {
      setLoading(true)
      const data = await get_students(params)
      setStudents(data.students)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadPrograms = async () => {
    try {
      const data = await get_programs()
      setPrograms(data)
    } catch (e) {
      console.error('Failed to load programs:', e)
    }
  }

  useEffect(() => {
    loadData(filters)
  }, [filters])

  useEffect(() => {
    loadPrograms()
  }, [])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleSearchChange = (value: string) => {
    if (debounce) clearTimeout(debounce)
    const timer = setTimeout(() => {
      setFilters(prev => ({ ...prev, search: value || undefined }))
    }, 300)
    setDebounce(timer)
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newStudent = await create_student(createForm)
      setStudents(prev => [newStudent, ...prev])
      setShowCreateModal(false)
      setCreateForm({ email: '', legal_name: '', date_of_birth: '', program_id: '' })
      setToast('Student created successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingStudent) return
    try {
      const updatedStudent = await update_student(editingStudent.id, editForm)
      setStudents(prev => prev.map(s => s.id === updatedStudent.id ? updatedStudent : s))
      setShowEditModal(false)
      setEditingStudent(null)
      setEditForm({})
      setToast('Student updated successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const openEditModal = (student: StudentResponse) => {
    setEditingStudent(student)
    setEditForm({
      preferred_name: student.preferred_name || '',
      phone: student.phone || '',
      accessibility_needs: student.accessibility_needs || ''
    })
    setShowEditModal(true)
  }

  const columns: Column<StudentResponse>[] = [
    {
      key: 'legal_name',
      header: 'Name',
      render: (_, row) => (
        <div>
          <div className="link">{row.legal_name}</div>
          {row.preferred_name && <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>({row.preferred_name})</div>}
        </div>
      )
    },
    { key: 'email', header: 'Email' },
    {
      key: 'program',
      header: 'Program',
      render: (_, row) => (
        <div>
          <div>{row.program.name}</div>
          <div className={`badge badge-${row.program.program_type}`}>{row.program.program_type}</div>
        </div>
      )
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => <span className={`pill pill-${value}`}>{String(value)}</span>
    },
    {
      key: 'profile_completion_pct',
      header: 'Completion',
      render: (value) => {
        const pct = Number(value) || 0
        const colorClass = pct <= 30 ? 'progress-low' : pct <= 70 ? 'progress-medium' : 'progress-high'
        return (
          <div>
            <div className="progress-bar">
              <div className={`progress-fill ${colorClass}`} style={{ width: `${pct}%` }} />
            </div>
            <div style={{ fontSize: '0.75rem', marginTop: '0.25rem' }}>{pct}%</div>
          </div>
        )
      }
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
        <button className="btn btn-sm btn-secondary" onClick={() => openEditModal(row)}>
          Edit
        </button>
      )
    }
  ]

  if (loading && students.length === 0) return <div className="loading">Loading students...</div>
  if (error) return <div className="error">Error: {error}</div>

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Students</h1>
        <p className="page-description">Manage student profiles and enrollment</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Student Directory</h2>
          <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
            + Add Student
          </button>
        </div>
        
        <div className="card-body">
          <div className="filters">
            <div className="input-group">
              <label>Search</label>
              <input
                type="text"
                className="input"
                placeholder="Name or email..."
                onChange={(e) => handleSearchChange(e.target.value)}
              />
            </div>
            
            <div className="input-group">
              <label>Program Type</label>
              <select
                className="select"
                value={filters.program_type || ''}
                onChange={(e) => setFilters(prev => ({ ...prev, program_type: e.target.value as any || undefined }))}
              >
                <option value="">All Types</option>
                {PROGRAM_TYPE_OPTIONS.map(type => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
            </div>
            
            <div className="input-group">
              <label>Status</label>
              <select
                className="select"
                value={filters.status || ''}
                onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value as any || undefined }))}
              >
                <option value="">All Status</option>
                {STUDENT_STATUS_OPTIONS.map(status => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </select>
            </div>
            
            <button className="btn btn-secondary" onClick={() => loadData(filters)}>
              Refresh
            </button>
          </div>
          
          <DataTable data={students} columns={columns} />
        </div>
      </div>

      {showCreateModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Add New Student</h3>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <form onSubmit={handleCreate}>
                <div className="form-group">
                  <label>Email *</label>
                  <input
                    type="email"
                    className="input"
                    required
                    value={createForm.email}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, email: e.target.value }))}
                  />
                </div>
                
                <div className="form-group">
                  <label>Legal Name *</label>
                  <input
                    type="text"
                    className="input"
                    required
                    value={createForm.legal_name}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, legal_name: e.target.value }))}
                  />
                </div>
                
                <div className="form-group">
                  <label>Preferred Name</label>
                  <input
                    type="text"
                    className="input"
                    value={createForm.preferred_name || ''}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, preferred_name: e.target.value }))}
                  />
                </div>
                
                <div className="form-group">
                  <label>Date of Birth *</label>
                  <input
                    type="date"
                    className="input"
                    required
                    value={createForm.date_of_birth}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, date_of_birth: e.target.value }))}
                  />
                </div>
                
                <div className="form-group">
                  <label>Gender Identity</label>
                  <select
                    className="select"
                    value={createForm.gender_identity || ''}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, gender_identity: e.target.value as any }))}
                  >
                    <option value="">Select...</option>
                    {GENDER_IDENTITY_OPTIONS.map(option => (
                      <option key={option} value={option}>{option.replace('_', ' ')}</option>
                    ))}
                  </select>
                </div>
                
                <div className="form-group">
                  <label>Phone</label>
                  <input
                    type="tel"
                    className="input"
                    value={createForm.phone || ''}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, phone: e.target.value }))}
                  />
                </div>
                
                <div className="form-group">
                  <label>Program *</label>
                  <select
                    className="select"
                    required
                    value={createForm.program_id}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, program_id: e.target.value }))}
                  >
                    <option value="">Select Program...</option>
                    {programs.map(program => (
                      <option key={program.id} value={program.id}>{program.name}</option>
                    ))}
                  </select>
                </div>
                
                <div className="form-actions">
                  <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary">Create Student</button>
                </div>
              </form>
            </div>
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
            <div className="modal-body">
              <form onSubmit={handleEdit}>
                <div className="form-group">
                  <label>Preferred Name</label>
                  <input
                    type="text"
                    className="input"
                    value={editForm.preferred_name || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, preferred_name: e.target.value }))}
                  />
                </div>
                
                <div className="form-group">
                  <label>Phone</label>
                  <input
                    type="tel"
                    className="input"
                    value={editForm.phone || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, phone: e.target.value }))}
                  />
                </div>
                
                <div className="form-group">
                  <label>Accessibility Needs</label>
                  <textarea
                    className="textarea"
                    value={editForm.accessibility_needs || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, accessibility_needs: e.target.value }))}
                  />
                </div>
                
                <div className="form-actions">
                  <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary">Update Student</button>
                </div>
              </form>
            </div>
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