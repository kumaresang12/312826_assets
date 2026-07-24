import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import DataTable, { Column } from '../components/DataTable'
import { get_students, create_student, update_student, delete_student, get_classes } from '../api-client'
import type { StudentResponse, StudentsListResponse, StudentCreateRequest, StudentUpdateRequest, StudentListParams, ClassListResponse } from '../types'

export default function StudentsPage() {
  const [students, setStudents] = useState<StudentResponse[]>([])
  const [classes, setClasses] = useState<ClassListResponse['classes']>([])
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editingStudent, setEditingStudent] = useState<StudentResponse | null>(null)
  const [filters, setFilters] = useState<StudentListParams>({})
  const [createForm, setCreateForm] = useState<StudentCreateRequest>({
    first_name: '',
    last_name: '',
    student_id: '',
    class_id: '',
    date_of_birth: '',
    parent_email: '',
    phone: ''
  })
  const [editForm, setEditForm] = useState<StudentUpdateRequest | null>(null)
  const navigate = useNavigate()

  useEffect(() => {
    loadData()
    loadClasses()
  }, [filters])

  const loadData = async () => {
    setLoading(true)
    try {
      const response = await get_students(filters)
      setStudents(response.students)
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadClasses = async () => {
    try {
      const response = await get_classes()
      setClasses(response.classes)
    } catch (error) {
      console.error('Failed to load classes:', error)
    }
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newStudent = await create_student(createForm)
      setStudents([...students, newStudent])
      setShowCreateModal(false)
      setCreateForm({
        first_name: '',
        last_name: '',
        student_id: '',
        class_id: '',
        date_of_birth: '',
        parent_email: '',
        phone: ''
      })
      setToast('Student created successfully')
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingStudent || !editForm) return
    
    try {
      const updatedStudent = await update_student(editingStudent.id, editForm)
      setStudents(students.map(s => s.id === editingStudent.id ? updatedStudent : s))
      setShowEditModal(false)
      setEditingStudent(null)
      setEditForm(null)
      setToast('Student updated successfully')
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this student?')) return
    
    try {
      await delete_student(id)
      setStudents(students.filter(s => s.id !== id))
      setToast('Student deleted successfully')
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const openEditModal = (student: StudentResponse) => {
    setEditingStudent(student)
    setEditForm({
      first_name: student.first_name,
      last_name: student.last_name,
      class_id: student.class_id,
      date_of_birth: student.date_of_birth,
      parent_email: student.parent_email,
      phone: student.phone
    })
    setShowEditModal(true)
  }

  const columns: Column<StudentResponse>[] = [
    { key: 'student_id', header: 'Student ID' },
    { key: 'first_name', header: 'First Name' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'class_name', header: 'Class' },
    {
      key: 'attendance_percentage',
      header: 'Attendance %',
      render: (value) => `${Number(value).toFixed(1)}%`
    },
    { key: 'parent_email', header: 'Parent Email' },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button
            className="btn btn-sm btn-primary"
            onClick={() => navigate(`/students/${row.id}`)}
          >
            View Details
          </button>
          <button
            className="icon-btn"
            onClick={() => openEditModal(row)}
            title="Edit"
          >
            ✏️
          </button>
          <button
            className="icon-btn"
            onClick={() => handleDelete(row.id)}
            title="Delete"
          >
            🗑️
          </button>
        </div>
      )
    }
  ]

  if (loading) {
    return <div className="loading">Loading students...</div>
  }

  return (
    <div>
      <div className="card-header">
        <h1 className="card-title">Students</h1>
        <button
          className="btn btn-primary"
          onClick={() => setShowCreateModal(true)}
        >
          + Add Student
        </button>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="form-label">Search</label>
          <input
            type="text"
            className="form-input"
            placeholder="Search students..."
            value={filters.search || ''}
            onChange={(e) => setFilters({ ...filters, search: e.target.value })}
          />
        </div>
        <div className="filter-group">
          <label className="form-label">Class</label>
          <select
            className="form-select"
            value={filters.class_id || ''}
            onChange={(e) => setFilters({ ...filters, class_id: e.target.value || undefined })}
          >
            <option value="">All Classes</option>
            {classes.map(cls => (
              <option key={cls.id} value={cls.id}>{cls.name}</option>
            ))}
          </select>
        </div>
        <button
          className="btn btn-secondary"
          onClick={() => loadData()}
          title="Refresh"
        >
          🔄
        </button>
      </div>

      <div className="card">
        <DataTable data={students} columns={columns} />
      </div>

      {showCreateModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Add Student</h2>
              <button
                className="modal-close"
                onClick={() => setShowCreateModal(false)}
              >
                ×
              </button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="form-group">
                <label className="form-label">First Name *</label>
                <input
                  type="text"
                  className="form-input"
                  value={createForm.first_name}
                  onChange={(e) => setCreateForm({ ...createForm, first_name: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Last Name *</label>
                <input
                  type="text"
                  className="form-input"
                  value={createForm.last_name}
                  onChange={(e) => setCreateForm({ ...createForm, last_name: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Student ID *</label>
                <input
                  type="text"
                  className="form-input"
                  value={createForm.student_id}
                  onChange={(e) => setCreateForm({ ...createForm, student_id: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Class *</label>
                <select
                  className="form-select"
                  value={createForm.class_id}
                  onChange={(e) => setCreateForm({ ...createForm, class_id: e.target.value })}
                  required
                >
                  <option value="">Select Class</option>
                  {classes.map(cls => (
                    <option key={cls.id} value={cls.id}>{cls.name}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Date of Birth</label>
                <input
                  type="date"
                  className="form-input"
                  value={createForm.date_of_birth}
                  onChange={(e) => setCreateForm({ ...createForm, date_of_birth: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Parent Email</label>
                <input
                  type="email"
                  className="form-input"
                  value={createForm.parent_email}
                  onChange={(e) => setCreateForm({ ...createForm, parent_email: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Phone</label>
                <input
                  type="tel"
                  className="form-input"
                  value={createForm.phone}
                  onChange={(e) => setCreateForm({ ...createForm, phone: e.target.value })}
                />
              </div>
              <div className="modal-actions">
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

      {showEditModal && editForm && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Edit Student</h2>
              <button
                className="modal-close"
                onClick={() => setShowEditModal(false)}
              >
                ×
              </button>
            </div>
            <form onSubmit={handleEdit}>
              <div className="form-group">
                <label className="form-label">First Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={editForm.first_name || ''}
                  onChange={(e) => setEditForm({ ...editForm, first_name: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Last Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={editForm.last_name || ''}
                  onChange={(e) => setEditForm({ ...editForm, last_name: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Class</label>
                <select
                  className="form-select"
                  value={editForm.class_id || ''}
                  onChange={(e) => setEditForm({ ...editForm, class_id: e.target.value })}
                >
                  <option value="">Select Class</option>
                  {classes.map(cls => (
                    <option key={cls.id} value={cls.id}>{cls.name}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Date of Birth</label>
                <input
                  type="date"
                  className="form-input"
                  value={editForm.date_of_birth || ''}
                  onChange={(e) => setEditForm({ ...editForm, date_of_birth: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Parent Email</label>
                <input
                  type="email"
                  className="form-input"
                  value={editForm.parent_email || ''}
                  onChange={(e) => setEditForm({ ...editForm, parent_email: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Phone</label>
                <input
                  type="tel"
                  className="form-input"
                  value={editForm.phone || ''}
                  onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                />
              </div>
              <div className="modal-actions">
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
          <button
            style={{ marginLeft: '1rem', background: 'none', border: 'none', color: 'white' }}
            onClick={() => setToast(null)}
          >
            ×
          </button>
        </div>
      )}
    </div>
  )
}