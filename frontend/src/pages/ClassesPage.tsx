import React, { useState, useEffect } from 'react'
import type { ClassResponse, ClassRequest } from '../types'
import { get_classes, create_class, update_class, delete_class } from '../api-client'
import DataTable, { Column } from '../components/DataTable'

function ClassesPage() {
  const [classes, setClasses] = useState<ClassResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showModal, setShowModal] = useState(false)
  const [editingClass, setEditingClass] = useState<ClassResponse | null>(null)
  const [form, setForm] = useState<ClassRequest>({
    name: '',
    section: '',
    teacher_id: '',
    max_students: 45
  })
  const [saving, setSaving] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

  const loadClasses = async () => {
    try {
      setLoading(true)
      const data = await get_classes()
      setClasses(data)
      setError(null)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadClasses()
  }, [])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleCreate = () => {
    setEditingClass(null)
    setForm({ name: '', section: '', teacher_id: '', max_students: 45 })
    setShowModal(true)
  }

  const handleEdit = (cls: ClassResponse) => {
    setEditingClass(cls)
    setForm({
      name: cls.name,
      section: cls.section || '',
      teacher_id: cls.teacher_id || '',
      max_students: cls.max_students
    })
    setShowModal(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    try {
      setSaving(true)
      
      if (editingClass) {
        const updated = await update_class(editingClass.id, form)
        setClasses(prev => prev.map(c => c.id === editingClass.id ? updated : c))
        setToast('Class updated successfully')
      } else {
        const created = await create_class(form)
        setClasses(prev => [...prev, created])
        setToast('Class created successfully')
      }
      
      setShowModal(false)
    } catch (e) {
      setToast((e as Error).message)
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (cls: ClassResponse) => {
    if (!window.confirm(`Are you sure you want to delete class "${cls.name}"?`)) return
    
    try {
      await delete_class(cls.id)
      setClasses(prev => prev.filter(c => c.id !== cls.id))
      setToast('Class deleted successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const columns: Column<ClassResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'section', header: 'Section' },
    { key: 'teacher_name', header: 'Teacher' },
    { key: 'current_students', header: 'Current Students' },
    { key: 'max_students', header: 'Max Students' },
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

  if (loading) return <div className="loading"><div className="spinner"></div></div>
  if (error) return <div className="error">Error: {error}</div>

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Classes</h1>
        <p className="page-subtitle">Manage class information</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">All Classes</h2>
          <button className="btn btn-primary" onClick={handleCreate}>
            + Add Class
          </button>
        </div>
        <div className="card-content">
          <DataTable data={classes} columns={columns} />
        </div>
      </div>

      {showModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">
                {editingClass ? 'Edit Class' : 'Create Class'}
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
                  <label className="form-label">Section</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.section}
                    onChange={(e) => setForm({ ...form, section: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Teacher ID</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.teacher_id}
                    onChange={(e) => setForm({ ...form, teacher_id: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Max Students *</label>
                  <input
                    type="number"
                    className="form-input"
                    value={form.max_students}
                    onChange={(e) => setForm({ ...form, max_students: Number(e.target.value) })}
                    min={1}
                    max={100}
                    required
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Saving...' : editingClass ? 'Update' : 'Create'}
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

export default ClassesPage