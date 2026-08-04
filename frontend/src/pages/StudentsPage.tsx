import React, { useState, useEffect } from 'react'
import type { StudentResponse, StudentRequest, StudentListParams, ClassResponse } from '../types'
import { get_students, create_student, update_student, delete_student, get_classes } from '../api-client'
import { STATUS_OPTIONS } from '../types'
import DataTable, { Column } from '../components/DataTable'

function StudentsPage() {
  const [students, setStudents] = useState<StudentResponse[]>([])
  const [classes, setClasses] = useState<ClassResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showModal, setShowModal] = useState(false)
  const [editingStudent, setEditingStudent] = useState<StudentResponse | null>(null)
  const [form, setForm] = useState<StudentRequest>({
    name: '',
    roll_number: '',
    class_id: '',
    email: '',
    phone: '',
    status: 'active'
  })
  const [filters, setFilters] = useState<StudentListParams>({
    page: 1,
    page_size: 10,
    sort_by: 'name',
    order: 'asc'
  })
  const [pagination, setPagination] = useState({ page: 1, page_size: 10, total_count: 0, total_pages: 0 })
  const [saving, setSaving] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

  const loadStudents = async (newFilters = filters) => {
    try {
      setLoading(true)
      const data = await get_students(newFilters)
      setStudents(data.data)
      setPagination(data.pagination)
      setError(null)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadClasses = async () => {
    try {
      const data = await get_classes()
      setClasses(data)
    } catch (e) {
      console.error('Failed to load classes:', e)
    }
  }

  useEffect(() => {
    loadStudents()
    loadClasses()
  }, [])

  useEffect(() => {
    loadStudents(filters)
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleCreate = () => {
    setEditingStudent(null)
    setForm({
      name: '',
      roll_number: '',
      class_id: '',
      email: '',
      phone: '',
      status: 'active'
    })
    setShowModal(true)
  }

  const handleEdit = (student: StudentResponse) => {
    setEditingStudent(student)
    setForm({
      name: student.name,
      roll_number: student.roll_number,
      class_id: student.class_id,
      email: student.email || '',
      phone: student.phone || '',
      status: student.status
    })
    setShowModal(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    try {
      setSaving(true)
      
      if (editingStudent) {
        const updated = await update_student(editingStudent.id, form)
        setStudents(prev => prev.map(s => s.id === editingStudent.id ? updated : s))
        setToast('Student updated successfully')
      } else {
        await create_student(form)
        loadStudents()
        setToast('Student created successfully')
      }
      
      setShowModal(false)
    } catch (e) {
      setToast((e as Error).message)
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (student: StudentResponse) => {
    if (!window.confirm(`Are you sure you want to delete student "${student.name}"?`)) return
    
    try {
      await delete_student(student.id)
      loadStudents()
      setToast('Student deleted successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const handleSort = (sortBy: string) => {
    setFilters(prev => ({
      ...prev,
      sort_by: sortBy as any,
      order: prev.sort_by === sortBy && prev.order === 'asc' ? 'desc' : 'asc',
      page: 1
    }))
  }

  const columns: Column<StudentResponse>[] = [
    {
      key: 'name',
      header: 'Name ↕️',
      render: (value) => <span onClick={() => handleSort('name')} style={{ cursor: 'pointer' }}>{String(value)}</span>
    },
    {
      key: 'roll_number',
      header: 'Roll Number ↕️',
      render: (value) => <span onClick={() => handleSort('roll_number')} style={{ cursor: 'pointer' }}>{String(value)}</span>
    },
    { key: 'class_name', header: 'Class' },
    { key: 'email', header: 'Email' },
    {
      key: 'status',
      header: 'Status',
      render: (value) => (
        <span className={`badge ${value === 'active' ? 'badge-success' : 'badge-danger'}`}>
          {String(value)}
        </span>
      )
    },
    {
      key: 'attendance_percentage',
      header: 'Attendance %',
      render: (value) => {
        const percentage = Number(value)
        return (
          <span className={`badge ${
            percentage >= 90 ? 'badge-success' : 
            percentage >= 75 ? 'badge-warning' : 'badge-danger'
          }`}>
            {percentage.toFixed(1)}%
          </span>
        )
      }
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="action-buttons">
          <button className="icon-btn" onClick={() => handleEdit(row)}>
            ✏️
          </button>
          <button className="icon-btn" onClick={() => handleDelete(row)}>
            🗑️
          </button>
        </div>
      )
    }
  ]

  if (loading && students.length === 0) return <div className="loading"><div className="spinner"></div></div>
  if (error) return <div className="error">Error: {error}</div>

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Students</h1>
        <p className="page-subtitle">Manage student information and attendance</p>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="form-label">Search</label>
          <input
            type="text"
            className="form-input"
            placeholder="Search students..."
            value={filters.search || ''}
            onChange={(e) => setFilters({ ...filters, search: e.target.value, page: 1 })}
          />
        </div>
        <div className="filter-group">
          <label className="form-label">Class</label>
          <select
            className="form-select"
            value={filters.class_id || ''}
            onChange={(e) => setFilters({ ...filters, class_id: e.target.value || undefined, page: 1 })}
          >
            <option value="">All Classes</option>
            {classes.map(cls => (
              <option key={cls.id} value={cls.id}>
                {cls.name} {cls.section && `- ${cls.section}`}
              </option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="form-label">Status</label>
          <select
            className="form-select"
            value={filters.status || ''}
            onChange={(e) => setFilters({ ...filters, status: (e.target.value || undefined) as any, page: 1 })}
          >
            <option value="">All Status</option>
            {STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">All Students ({pagination.total_count})</h2>
          <button className="btn btn-primary" onClick={handleCreate}>
            + Add Student
          </button>
        </div>
        <div className="card-content">
          <DataTable data={students} columns={columns} />
          
          {pagination.total_pages > 1 && (
            <div className="pagination">
              <button
                className="pagination-btn"
                disabled={pagination.page === 1}
                onClick={() => setFilters({ ...filters, page: pagination.page - 1 })}
              >
                Previous
              </button>
              {Array.from({ length: pagination.total_pages }, (_, i) => i + 1).map(page => (
                <button
                  key={page}
                  className={`pagination-btn ${page === pagination.page ? 'active' : ''}`}
                  onClick={() => setFilters({ ...filters, page })}
                >
                  {page}
                </button>
              ))}
              <button
                className="pagination-btn"
                disabled={pagination.page === pagination.total_pages}
                onClick={() => setFilters({ ...filters, page: pagination.page + 1 })}
              >
                Next
              </button>
            </div>
          )}
        </div>
      </div>

      {showModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">
                {editingStudent ? 'Edit Student' : 'Create Student'}
              </h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>
                ×
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-content">
                <div className="form-group">
                  <label className="form-label">Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Roll Number *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.roll_number}
                    onChange={(e) => setForm({ ...form, roll_number: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Class *</label>
                  <select
                    className="form-select"
                    value={form.class_id}
                    onChange={(e) => setForm({ ...form, class_id: e.target.value })}
                    required
                  >
                    <option value="">Select Class</option>
                    {classes.map(cls => (
                      <option key={cls.id} value={cls.id}>
                        {cls.name} {cls.section && `- ${cls.section}`}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input
                    type="email"
                    className="form-input"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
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
                  <label className="form-label">Status *</label>
                  <select
                    className="form-select"
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value as any })}
                    required
                  >
                    {STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Saving...' : editingStudent ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('Error') ? 'error' : ''}`}>
          {toast}
        </div>
      )}
    </div>
  )
}

export default StudentsPage