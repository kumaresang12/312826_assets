import React, { useState, useEffect } from 'react'
import DataTable from '../components/DataTable'
import { get_students, create_student, update_student, delete_student } from '../api-client'
import type { StudentResponse, StudentRequest, StudentListParams, Column } from '../types'

export default function StudentsPage() {
  const [students, setStudents] = useState<StudentResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [filters, setFilters] = useState<StudentListParams>({})
  const [showModal, setShowModal] = useState(false)
  const [editingStudent, setEditingStudent] = useState<StudentResponse | null>(null)
  const [form, setForm] = useState<StudentRequest>({
    student_id: '',
    name: '',
    class_section: '',
    email: '',
    phone: '',
    is_active: true
  })
  const [submitting, setSubmitting] = useState(false)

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
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleCreate = () => {
    setEditingStudent(null)
    setForm({
      student_id: '',
      name: '',
      class_section: '',
      email: '',
      phone: '',
      is_active: true
    })
    setShowModal(true)
  }

  const handleEdit = (student: StudentResponse) => {
    setEditingStudent(student)
    setForm({
      student_id: student.student_id,
      name: student.name,
      class_section: student.class_section,
      email: student.email || '',
      phone: student.phone || '',
      is_active: student.is_active
    })
    setShowModal(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    
    try {
      if (editingStudent) {
        const updated = await update_student(editingStudent.id, form)
        setStudents(prev => prev.map(s => s.id === updated.id ? updated : s))
        setToast('Student updated successfully')
      } else {
        const created = await create_student(form)
        setStudents(prev => [created, ...prev])
        setToast('Student created successfully')
      }
      setShowModal(false)
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async (student: StudentResponse) => {
    if (!window.confirm(`Are you sure you want to delete ${student.name}?`)) return
    
    try {
      await delete_student(student.id)
      setStudents(prev => prev.filter(s => s.id !== student.id))
      setToast('Student deleted successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const columns: Column<StudentResponse>[] = [
    { key: 'student_id', header: 'Student ID' },
    { key: 'name', header: 'Name' },
    { key: 'class_section', header: 'Class' },
    { key: 'email', header: 'Email', render: (value) => value || '-' },
    { key: 'phone', header: 'Phone', render: (value) => value || '-' },
    { 
      key: 'is_active', 
      header: 'Status',
      render: (value) => (
        <span className={`badge ${value ? 'badge-success' : 'badge-gray'}`}>
          {value ? 'Active' : 'Inactive'}
        </span>
      )
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button 
            className="btn btn-secondary btn-sm"
            onClick={() => handleEdit(row)}
          >
            Edit
          </button>
          <button 
            className="btn btn-danger btn-sm"
            onClick={() => handleDelete(row)}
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
        <p className="page-subtitle">Manage student records</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Student List</h2>
          <button className="btn btn-primary" onClick={handleCreate}>
            Add Student
          </button>
        </div>
        
        <div className="card-content">
          <div className="filters">
            <div className="input-group">
              <label className="label">Search</label>
              <input 
                type="text"
                className="input"
                placeholder="Search by name or student ID"
                value={filters.search || ''}
                onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
              />
            </div>
            
            <div className="input-group">
              <label className="label">Class</label>
              <select 
                className="select"
                value={filters.class_section || ''}
                onChange={(e) => setFilters(prev => ({ ...prev, class_section: e.target.value || undefined }))}
              >
                <option value="">All Classes</option>
                <option value="1A">1A</option>
                <option value="1B">1B</option>
                <option value="2A">2A</option>
                <option value="2B">2B</option>
              </select>
            </div>
            
            <div className="input-group">
              <label className="label">Status</label>
              <select 
                className="select"
                value={filters.is_active === undefined ? '' : String(filters.is_active)}
                onChange={(e) => {
                  const value = e.target.value
                  setFilters(prev => ({ 
                    ...prev, 
                    is_active: value === '' ? undefined : value === 'true'
                  }))
                }}
              >
                <option value="">All</option>
                <option value="true">Active</option>
                <option value="false">Inactive</option>
              </select>
            </div>
          </div>

          {error && <div className="error">{error}</div>}
          
          <DataTable 
            data={students}
            columns={columns}
            loading={loading}
            emptyMessage="No students found"
          />
        </div>
      </div>

      {showModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">
                {editingStudent ? 'Edit Student' : 'Add Student'}
              </h3>
              <button 
                className="btn btn-secondary btn-sm"
                onClick={() => setShowModal(false)}
              >
                ×
              </button>
            </div>
            
            <form onSubmit={handleSubmit}>
              <div className="modal-content">
                <div className="form-grid form-grid-2">
                  <div className="input-group">
                    <label className="label">Student ID *</label>
                    <input 
                      type="text"
                      className="input"
                      value={form.student_id}
                      onChange={(e) => setForm(prev => ({ ...prev, student_id: e.target.value }))}
                      required
                    />
                  </div>
                  
                  <div className="input-group">
                    <label className="label">Name *</label>
                    <input 
                      type="text"
                      className="input"
                      value={form.name}
                      onChange={(e) => setForm(prev => ({ ...prev, name: e.target.value }))}
                      required
                    />
                  </div>
                  
                  <div className="input-group">
                    <label className="label">Class *</label>
                    <select 
                      className="select"
                      value={form.class_section}
                      onChange={(e) => setForm(prev => ({ ...prev, class_section: e.target.value }))}
                      required
                    >
                      <option value="">Select Class</option>
                      <option value="1A">1A</option>
                      <option value="1B">1B</option>
                      <option value="2A">2A</option>
                      <option value="2B">2B</option>
                    </select>
                  </div>
                  
                  <div className="input-group">
                    <label className="label">Email</label>
                    <input 
                      type="email"
                      className="input"
                      value={form.email}
                      onChange={(e) => setForm(prev => ({ ...prev, email: e.target.value }))}
                    />
                  </div>
                  
                  <div className="input-group">
                    <label className="label">Phone</label>
                    <input 
                      type="text"
                      className="input"
                      value={form.phone}
                      onChange={(e) => setForm(prev => ({ ...prev, phone: e.target.value }))}
                    />
                  </div>
                  
                  <div className="input-group">
                    <label className="checkbox">
                      <input 
                        type="checkbox"
                        checked={form.is_active}
                        onChange={(e) => setForm(prev => ({ ...prev, is_active: e.target.checked }))}
                      />
                      Active
                    </label>
                  </div>
                </div>
              </div>
              
              <div className="modal-footer">
                <button 
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowModal(false)}
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="btn btn-primary"
                  disabled={submitting}
                >
                  {submitting ? 'Saving...' : 'Save'}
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