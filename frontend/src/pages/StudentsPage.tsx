import React, { useState, useEffect } from 'react'
import type { StudentResponse, StudentRequest, StudentListParams, ClassResponse } from '../types'
import { get_students, create_student, update_student, delete_student, get_classes } from '../api-client'
import DataTable, { Column } from '../components/DataTable'

export default function StudentsPage() {
  const [students, setStudents] = useState<StudentResponse[]>([])
  const [classes, setClasses] = useState<ClassResponse[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [showModal, setShowModal] = useState(false)
  const [editingStudent, setEditingStudent] = useState<StudentResponse | null>(null)
  const [form, setForm] = useState<StudentRequest>({
    name: '',
    roll_number: '',
    class_id: '',
    email: '',
    phone: '',
    parent_name: '',
    parent_phone: '',
    address: '',
    date_of_birth: '',
  })
  const [filters, setFilters] = useState<StudentListParams>({
    search: '',
    class_id: '',
    grade: '',
    sort_by: 'name',
    order: 'asc',
    page: 1,
    page_size: 50,
  })
  const [saving, setSaving] = useState(false)

  const loadData = async () => {
    try {
      setLoading(true)
      setError(null)
      const [studentsData, classesData] = await Promise.all([
        get_students(filters),
        get_classes(),
      ])
      setStudents(studentsData.items)
      setTotal(studentsData.total)
      setClasses(classesData)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      setSaving(true)
      if (editingStudent) {
        const updated = await update_student(editingStudent.id, form)
        setStudents(students.map(s => s.id === updated.id ? updated : s))
        setToast('Student updated successfully')
      } else {
        const created = await create_student(form)
        setStudents([created, ...students])
        setToast('Student created successfully')
      }
      setShowModal(false)
      resetForm()
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setSaving(false)
    }
  }

  const handleEdit = (student: StudentResponse) => {
    setEditingStudent(student)
    setForm({
      name: student.name,
      roll_number: student.roll_number,
      class_id: student.class_id,
      email: student.email || '',
      phone: student.phone || '',
      parent_name: student.parent_name || '',
      parent_phone: student.parent_phone || '',
      address: student.address || '',
      date_of_birth: student.date_of_birth || '',
    })
    setShowModal(true)
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this student?')) return
    try {
      await delete_student(id)
      setStudents(students.filter(s => s.id !== id))
      setToast('Student deleted successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const resetForm = () => {
    setForm({
      name: '',
      roll_number: '',
      class_id: '',
      email: '',
      phone: '',
      parent_name: '',
      parent_phone: '',
      address: '',
      date_of_birth: '',
    })
    setEditingStudent(null)
  }

  const columns: Column<StudentResponse>[] = [
    { key: 'roll_number', header: 'Roll Number' },
    { key: 'name', header: 'Name' },
    { key: 'class_name', header: 'Class' },
    {
      key: 'email',
      header: 'Email',
      render: (value) => value || 'Not provided'
    },
    {
      key: 'phone',
      header: 'Phone',
      render: (value) => value || 'Not provided'
    },
    {
      key: 'attendance_percentage',
      header: 'Attendance %',
      render: (value) => {
        const percentage = Number(value)
        const className = percentage >= 90 ? 'badge-success' : 
                         percentage >= 75 ? 'badge-warning' : 'badge-error'
        return (
          <span className={`badge ${className}`}>
            {percentage.toFixed(1)}%
          </span>
        )
      }
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button
            className="button button-sm button-secondary"
            onClick={() => handleEdit(row)}
          >
            Edit
          </button>
          <button
            className="button button-sm button-error"
            onClick={() => handleDelete(row.id)}
          >
            Delete
          </button>
        </div>
      )
    }
  ]

  const grades = [...new Set(classes.map(c => c.grade))].sort()
  const totalPages = Math.ceil(total / (filters.page_size || 50))

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Students</h1>
        <p className="page-subtitle">Manage student records</p>
      </div>

      <div className="filters">
        <div className="form-group">
          <label className="form-label">Search</label>
          <input
            type="text"
            className="form-input"
            value={filters.search}
            onChange={(e) => setFilters({ ...filters, search: e.target.value, page: 1 })}
            placeholder="Search by name or roll number..."
          />
        </div>
        <div className="form-group">
          <label className="form-label">Class</label>
          <select
            className="form-select"
            value={filters.class_id}
            onChange={(e) => setFilters({ ...filters, class_id: e.target.value, page: 1 })}
          >
            <option value="">All Classes</option>
            {classes.map(cls => (
              <option key={cls.id} value={cls.id}>
                {cls.name} ({cls.grade}-{cls.section})
              </option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Grade</label>
          <select
            className="form-select"
            value={filters.grade}
            onChange={(e) => setFilters({ ...filters, grade: e.target.value, page: 1 })}
          >
            <option value="">All Grades</option>
            {grades.map(grade => (
              <option key={grade} value={grade}>{grade}</option>
            ))}
          </select>
        </div>
        <button
          className="button button-primary"
          onClick={() => {
            resetForm()
            setShowModal(true)
          }}
          style={{ alignSelf: 'flex-end' }}
        >
          + Add Student
        </button>
      </div>

      <div className="card">
        <DataTable
          data={students}
          columns={columns}
          loading={loading}
          emptyMessage="No students found"
        />

        {totalPages > 1 && (
          <div className="pagination">
            <button
              onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}
              disabled={(filters.page || 1) <= 1}
            >
              Previous
            </button>
            <span>Page {filters.page || 1} of {totalPages}</span>
            <button
              onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}
              disabled={(filters.page || 1) >= totalPages}
            >
              Next
            </button>
          </div>
        )}
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">
                {editingStudent ? 'Edit Student' : 'Create Student'}
              </h2>
              <button
                onClick={() => setShowModal(false)}
                style={{ background: 'none', border: 'none', fontSize: '1.5rem', cursor: 'pointer' }}
              >
                ×
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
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
                </div>
                <div className="form-group">
                  <label className="form-label">Class *</label>
                  <select
                    className="form-select"
                    value={form.class_id}
                    onChange={(e) => setForm({ ...form, class_id: e.target.value })}
                    required
                  >
                    <option value="">Select a class</option>
                    {classes.map(cls => (
                      <option key={cls.id} value={cls.id}>
                        {cls.name} ({cls.grade}-{cls.section})
                      </option>
                    ))}
                  </select>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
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
                      type="text"
                      className="form-input"
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    />
                  </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label">Parent Name</label>
                    <input
                      type="text"
                      className="form-input"
                      value={form.parent_name}
                      onChange={(e) => setForm({ ...form, parent_name: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Parent Phone</label>
                    <input
                      type="text"
                      className="form-input"
                      value={form.parent_phone}
                      onChange={(e) => setForm({ ...form, parent_phone: e.target.value })}
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Date of Birth</label>
                  <input
                    type="date"
                    className="form-input"
                    value={form.date_of_birth}
                    onChange={(e) => setForm({ ...form, date_of_birth: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Address</label>
                  <textarea
                    className="form-textarea"
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                    rows={3}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="button button-secondary"
                  onClick={() => setShowModal(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="button button-primary"
                  disabled={saving}
                >
                  {saving ? 'Saving...' : editingStudent ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('Error') ? 'toast-error' : 'toast-success'}`}>
          {toast}
        </div>
      )}
    </div>
  )
}