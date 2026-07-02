import { useState, useEffect } from 'react'
import { get_classes, create_class, update_class, delete_class } from '../api-client'
import DataTable from '../components/DataTable'
import type { ClassResponse, ClassCreateRequest, ClassUpdateRequest, ClassListParams } from '../types'
import type { Column } from '../components/DataTable'

export default function ClassesPage() {
  const [classes, setClasses] = useState<ClassResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editingClass, setEditingClass] = useState<ClassResponse | null>(null)
  const [filters, setFilters] = useState<ClassListParams>({})
  const [createForm, setCreateForm] = useState<ClassCreateRequest>({
    name: '',
    grade_level: '',
    campus_id: '',
    teacher_id: '',
    subject: '',
    room_number: '',
    capacity: undefined,
    schedule: ''
  })
  const [editForm, setEditForm] = useState<ClassUpdateRequest>({})

  useEffect(() => {
    loadClasses()
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const loadClasses = async () => {
    try {
      setLoading(true)
      const data = await get_classes(filters)
      setClasses(data.items)
      setError(null)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newClass = await create_class(createForm)
      setClasses(prev => [newClass, ...prev])
      setShowCreateModal(false)
      setCreateForm({
        name: '',
        grade_level: '',
        campus_id: '',
        teacher_id: '',
        subject: '',
        room_number: '',
        capacity: undefined,
        schedule: ''
      })
      setToast('Class created successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingClass) return
    try {
      const updatedClass = await update_class(editingClass.id, editForm)
      setClasses(prev => prev.map(cls => cls.id === updatedClass.id ? updatedClass : cls))
      setShowEditModal(false)
      setEditingClass(null)
      setEditForm({})
      setToast('Class updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this class?')) return
    try {
      await delete_class(id)
      setClasses(prev => prev.filter(cls => cls.id !== id))
      setToast('Class deleted successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const openEditModal = (classItem: ClassResponse) => {
    setEditingClass(classItem)
    setEditForm({
      name: classItem.name,
      subject: classItem.subject || '',
      room_number: classItem.room_number || '',
      capacity: classItem.capacity || undefined,
      schedule: classItem.schedule || ''
    })
    setShowEditModal(true)
  }

  const getCapacityBadge = (enrolled: number, capacity: number | null) => {
    if (!capacity) return <span className="badge badge-gray">No limit</span>
    const percentage = (enrolled / capacity) * 100
    if (percentage < 80) return <span className="badge badge-success">{enrolled}/{capacity}</span>
    if (percentage <= 100) return <span className="badge badge-warning">{enrolled}/{capacity}</span>
    return <span className="badge badge-error">{enrolled}/{capacity}</span>
  }

  const columns: Column<ClassResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'grade_level', header: 'Grade Level' },
    { key: 'subject', header: 'Subject', render: (value) => value || '-' },
    { key: 'room_number', header: 'Room', render: (value) => value || '-' },
    { key: 'teacher_name', header: 'Teacher' },
    { 
      key: 'enrolled_count', 
      header: 'Enrollment',
      render: (_, row) => getCapacityBadge(row.enrolled_count, row.capacity)
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-sm btn-secondary" onClick={() => openEditModal(row)}>
            Edit
          </button>
          <button className="btn btn-sm btn-danger" onClick={() => handleDelete(row.id)}>
            Delete
          </button>
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Classes</h1>
        <p className="page-subtitle">Manage class schedules and enrollment</p>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Grade Level</label>
          <select
            className="select"
            value={filters.grade_level || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, grade_level: e.target.value || undefined }))}
          >
            <option value="">All Grades</option>
            {['K', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'].map(grade => (
              <option key={grade} value={grade}>{grade}</option>
            ))}
          </select>
        </div>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          + Add Class
        </button>
      </div>

      {error && (
        <div className="toast toast-error">
          <strong>Error:</strong> {error}
        </div>
      )}

      {toast && (
        <div className="toast toast-success">
          {toast}
        </div>
      )}

      <DataTable
        data={classes}
        columns={columns}
        loading={loading}
        emptyMessage="No classes found"
      />

      {showCreateModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Create New Class</h3>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name *</label>
                  <input
                    className="form-input"
                    value={createForm.name}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, name: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Grade Level *</label>
                  <select
                    className="form-input"
                    value={createForm.grade_level}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, grade_level: e.target.value }))}
                    required
                  >
                    <option value="">Select Grade</option>
                    {['K', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'].map(grade => (
                      <option key={grade} value={grade}>{grade}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Subject</label>
                  <input
                    className="form-input"
                    value={createForm.subject}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, subject: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Room Number</label>
                  <input
                    className="form-input"
                    value={createForm.room_number}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, room_number: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Capacity</label>
                  <input
                    type="number"
                    className="form-input"
                    value={createForm.capacity || ''}
                    onChange={(e) => setCreateForm(prev => ({ 
                      ...prev, 
                      capacity: e.target.value ? Number(e.target.value) : undefined 
                    }))}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create Class
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && editingClass && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Edit Class</h3>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name</label>
                  <input
                    className="form-input"
                    value={editForm.name || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, name: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Subject</label>
                  <input
                    className="form-input"
                    value={editForm.subject || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, subject: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Room Number</label>
                  <input
                    className="form-input"
                    value={editForm.room_number || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, room_number: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Capacity</label>
                  <input
                    type="number"
                    className="form-input"
                    value={editForm.capacity || ''}
                    onChange={(e) => setEditForm(prev => ({ 
                      ...prev, 
                      capacity: e.target.value ? Number(e.target.value) : undefined 
                    }))}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update Class
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}