import React, { useState, useEffect } from 'react'
import type { ClassResponse, ClassRequest, UserResponse } from '../types'
import { get_classes, create_class, update_class, delete_class, get_users } from '../api-client'
import DataTable, { Column } from '../components/DataTable'

export default function ClassesPage() {
  const [classes, setClasses] = useState<ClassResponse[]>([])
  const [users, setUsers] = useState<UserResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [showModal, setShowModal] = useState(false)
  const [editingClass, setEditingClass] = useState<ClassResponse | null>(null)
  const [form, setForm] = useState<ClassRequest>({
    name: '',
    grade: '',
    section: '',
    teacher_id: '',
    room_number: '',
    capacity: undefined,
  })
  const [filters, setFilters] = useState({ search: '', grade: '', teacher_id: '' })
  const [saving, setSaving] = useState(false)

  const loadData = async () => {
    try {
      setLoading(true)
      setError(null)
      const [classesData, usersData] = await Promise.all([
        get_classes(filters),
        get_users({ role: 'teacher' }),
      ])
      setClasses(classesData)
      setUsers(usersData)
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
      if (editingClass) {
        const updated = await update_class(editingClass.id, form)
        setClasses(classes.map(c => c.id === updated.id ? updated : c))
        setToast('Class updated successfully')
      } else {
        const created = await create_class(form)
        setClasses([...classes, created])
        setToast('Class created successfully')
      }
      setShowModal(false)
      resetForm()
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setSaving(false)
    }
  }

  const handleEdit = (cls: ClassResponse) => {
    setEditingClass(cls)
    setForm({
      name: cls.name,
      grade: cls.grade,
      section: cls.section,
      teacher_id: cls.teacher_id || '',
      room_number: cls.room_number || '',
      capacity: cls.capacity || undefined,
    })
    setShowModal(true)
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this class?')) return
    try {
      await delete_class(id)
      setClasses(classes.filter(c => c.id !== id))
      setToast('Class deleted successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const resetForm = () => {
    setForm({
      name: '',
      grade: '',
      section: '',
      teacher_id: '',
      room_number: '',
      capacity: undefined,
    })
    setEditingClass(null)
  }

  const columns: Column<ClassResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'grade', header: 'Grade' },
    { key: 'section', header: 'Section' },
    {
      key: 'teacher_name',
      header: 'Teacher',
      render: (value) => value || 'No teacher assigned'
    },
    { key: 'student_count', header: 'Students' },
    {
      key: 'room_number',
      header: 'Room',
      render: (value) => value || 'Not assigned'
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

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Classes</h1>
        <p className="page-subtitle">Manage class information</p>
      </div>

      <div className="filters">
        <div className="form-group">
          <label className="form-label">Search</label>
          <input
            type="text"
            className="form-input"
            value={filters.search}
            onChange={(e) => setFilters({ ...filters, search: e.target.value })}
            placeholder="Search by name..."
          />
        </div>
        <div className="form-group">
          <label className="form-label">Grade</label>
          <select
            className="form-select"
            value={filters.grade}
            onChange={(e) => setFilters({ ...filters, grade: e.target.value })}
          >
            <option value="">All Grades</option>
            {grades.map(grade => (
              <option key={grade} value={grade}>{grade}</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Teacher</label>
          <select
            className="form-select"
            value={filters.teacher_id}
            onChange={(e) => setFilters({ ...filters, teacher_id: e.target.value })}
          >
            <option value="">All Teachers</option>
            {users.map(user => (
              <option key={user.id} value={user.id}>{user.name}</option>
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
          + Add Class
        </button>
      </div>

      <div className="card">
        <DataTable
          data={classes}
          columns={columns}
          loading={loading}
          emptyMessage="No classes found"
        />
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">
                {editingClass ? 'Edit Class' : 'Create Class'}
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
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label">Grade *</label>
                    <input
                      type="text"
                      className="form-input"
                      value={form.grade}
                      onChange={(e) => setForm({ ...form, grade: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Section *</label>
                    <input
                      type="text"
                      className="form-input"
                      value={form.section}
                      onChange={(e) => setForm({ ...form, section: e.target.value })}
                      required
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Teacher</label>
                  <select
                    className="form-select"
                    value={form.teacher_id}
                    onChange={(e) => setForm({ ...form, teacher_id: e.target.value })}
                  >
                    <option value="">Select a teacher</option>
                    {users.map(user => (
                      <option key={user.id} value={user.id}>{user.name}</option>
                    ))}
                  </select>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label">Room Number</label>
                    <input
                      type="text"
                      className="form-input"
                      value={form.room_number}
                      onChange={(e) => setForm({ ...form, room_number: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Capacity</label>
                    <input
                      type="number"
                      className="form-input"
                      value={form.capacity || ''}
                      onChange={(e) => setForm({ ...form, capacity: e.target.value ? Number(e.target.value) : undefined })}
                      min="1"
                      max="100"
                    />
                  </div>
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
                  {saving ? 'Saving...' : editingClass ? 'Update' : 'Create'}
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