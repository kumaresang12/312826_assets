import React, { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { get_students, create_student, update_student, delete_student, get_classes } from '../api-client'
import type { StudentResponse, StudentsListParams, StudentRequest, ClassResponse } from '../types'
import { STUDENT_STATUS_OPTIONS, GENDER_OPTIONS } from '../types'

export default function StudentsPage() {
  const [students, setStudents] = useState<StudentResponse[]>([])
  const [classes, setClasses] = useState<ClassResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState<StudentsListParams>({})
  const [showModal, setShowModal] = useState(false)
  const [editingStudent, setEditingStudent] = useState<StudentResponse | null>(null)
  const [form, setForm] = useState<StudentRequest>({
    first_name: '',
    last_name: '',
    date_of_birth: '',
    gender: 'male',
    class_id: '',
    parent_name: '',
    parent_phone: '',
    parent_email: '',
    address: '',
    status: 'active',
    notes: ''
  })
  const [toast, setToast] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [pageSize] = useState(20)

  useEffect(() => {
    loadData()
  }, [filters])

  useEffect(() => {
    loadClasses()
  }, [])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const loadData = async () => {
    setLoading(true)
    try {
      const result = await get_students({ ...filters, page, page_size: pageSize })
      setStudents(result.students)
      setTotal(result.total)
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadClasses = async () => {
    try {
      const result = await get_classes()
      setClasses(result.classes)
    } catch (error) {
      console.error('Failed to load classes:', error)
    }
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
      setEditingStudent(null)
      resetForm()
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this student?')) return
    try {
      await delete_student(id)
      setStudents(prev => prev.filter(s => s.id !== id))
      setToast('Student deleted successfully')
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const handleEdit = (student: StudentResponse) => {
    setEditingStudent(student)
    setForm({
      first_name: student.first_name,
      last_name: student.last_name,
      date_of_birth: student.date_of_birth,
      gender: student.gender,
      class_id: student.class_id,
      parent_name: student.parent_name || '',
      parent_phone: student.parent_phone || '',
      parent_email: student.parent_email || '',
      address: student.address || '',
      status: student.status,
      notes: student.notes || ''
    })
    setShowModal(true)
  }

  const resetForm = () => {
    setForm({
      first_name: '',
      last_name: '',
      date_of_birth: '',
      gender: 'male',
      class_id: '',
      parent_name: '',
      parent_phone: '',
      parent_email: '',
      address: '',
      status: 'active',
      notes: ''
    })
  }

  const handleFilterChange = (key: keyof StudentsListParams, value: string) => {
    setFilters(prev => ({
      ...prev,
      [key]: value || undefined,
      page: 1
    }))
    setPage(1)
  }

  const columns: Column<StudentResponse>[] = [
    { key: 'student_id', header: 'ID' },
    { key: 'full_name', header: 'Name' },
    { key: 'class_name', header: 'Class' },
    { 
      key: 'status', 
      header: 'Status',
      render: (value) => (
        <span className={`status-pill status-${value}`}>
          {String(value)}
        </span>
      )
    },
    { key: 'parent_phone', header: 'Parent Phone' },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="table-actions">
          <button
            onClick={() => handleEdit(row)}
            className="btn btn-sm btn-secondary"
          >
            Edit
          </button>
          <button
            onClick={() => handleDelete(row.id)}
            className="btn btn-sm btn-danger"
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
        <button
          onClick={() => {
            resetForm()
            setEditingStudent(null)
            setShowModal(true)
          }}
          className="btn btn-primary"
        >
          + Add Student
        </button>
      </div>

      <div className="page-filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input
            type="text"
            className="input"
            placeholder="Search by name or ID..."
            value={filters.search || ''}
            onChange={(e) => handleFilterChange('search', e.target.value)}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Class</label>
          <select
            className="select"
            value={filters.class_id || ''}
            onChange={(e) => handleFilterChange('class_id', e.target.value)}
          >
            <option value="">All Classes</option>
            {classes.map((cls) => (
              <option key={cls.id} value={cls.id}>{cls.name}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="select"
            value={filters.status || ''}
            onChange={(e) => handleFilterChange('status', e.target.value)}
          >
            <option value="">All Statuses</option>
            {STUDENT_STATUS_OPTIONS.map((status) => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="card">
        <DataTable
          data={students}
          columns={columns}
          loading={loading}
        />
        {!loading && total > pageSize && (
          <div className="pagination">
            <button
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page === 1}
              className="btn btn-secondary"
            >
              Previous
            </button>
            <span className="pagination-info">
              Page {page} of {Math.ceil(total / pageSize)} ({total} total)
            </span>
            <button
              onClick={() => setPage(p => p + 1)}
              disabled={page >= Math.ceil(total / pageSize)}
              className="btn btn-secondary"
            >
              Next
            </button>
          </div>
        )}
      </div>

      {showModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">
                {editingStudent ? 'Edit Student' : 'Add Student'}
              </h2>
              <button
                onClick={() => setShowModal(false)}
                className="modal-close"
              >
                ×
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">
                    First Name <span className="form-required">*</span>
                  </label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.first_name}
                    onChange={(e) => setForm(prev => ({ ...prev, first_name: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">
                    Last Name <span className="form-required">*</span>
                  </label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.last_name}
                    onChange={(e) => setForm(prev => ({ ...prev, last_name: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">
                    Date of Birth <span className="form-required">*</span>
                  </label>
                  <input
                    type="date"
                    className="form-input"
                    value={form.date_of_birth}
                    onChange={(e) => setForm(prev => ({ ...prev, date_of_birth: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">
                    Gender <span className="form-required">*</span>
                  </label>
                  <select
                    className="form-select"
                    value={form.gender}
                    onChange={(e) => setForm(prev => ({ ...prev, gender: e.target.value as typeof form.gender }))}
                    required
                  >
                    {GENDER_OPTIONS.map((gender) => (
                      <option key={gender} value={gender}>{gender}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">
                    Class <span className="form-required">*</span>
                  </label>
                  <select
                    className="form-select"
                    value={form.class_id}
                    onChange={(e) => setForm(prev => ({ ...prev, class_id: e.target.value }))}
                    required
                  >
                    <option value="">Select Class</option>
                    {classes.map((cls) => (
                      <option key={cls.id} value={cls.id}>{cls.name}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Parent Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.parent_name}
                    onChange={(e) => setForm(prev => ({ ...prev, parent_name: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Parent Phone</label>
                  <input
                    type="tel"
                    className="form-input"
                    value={form.parent_phone}
                    onChange={(e) => setForm(prev => ({ ...prev, parent_phone: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Parent Email</label>
                  <input
                    type="email"
                    className="form-input"
                    value={form.parent_email}
                    onChange={(e) => setForm(prev => ({ ...prev, parent_email: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Address</label>
                  <textarea
                    className="form-textarea"
                    value={form.address}
                    onChange={(e) => setForm(prev => ({ ...prev, address: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea
                    className="form-textarea"
                    value={form.notes}
                    onChange={(e) => setForm(prev => ({ ...prev, notes: e.target.value }))}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="btn btn-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn btn-primary"
                >
                  {submitting ? 'Saving...' : editingStudent ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('successfully') ? 'toast-success' : 'toast-error'}`}>
          {toast}
        </div>
      )}
    </div>
  )
}