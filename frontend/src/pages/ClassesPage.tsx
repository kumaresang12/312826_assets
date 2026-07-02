import { useState, useEffect } from 'react'
import { get_classes, create_class, update_class, delete_class } from '../api-client'
import DataTable, { Column } from '../components/DataTable'
import type { Class, ClassRequest, ClassesListParams } from '../types'

export default function ClassesPage() {
  const [classes, setClasses] = useState<Class[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [filters, setFilters] = useState<ClassesListParams>({})
  const [showModal, setShowModal] = useState(false)
  const [editingClass, setEditingClass] = useState<Class | null>(null)
  const [form, setForm] = useState<ClassRequest>({
    name: '',
    instructor_id: '',
    program: '',
    date: new Date().toISOString().split('T')[0],
    start_time: '09:00',
    end_time: '17:00',
    location: '',
    description: '',
    max_students: 30
  })

  const loadClasses = async (params: ClassesListParams = {}) => {
    try {
      setLoading(true)
      const response = await get_classes(params)
      setClasses(response.results)
      setError(null)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadClasses(filters)
  }, [filters])

  const handleFilterChange = (key: keyof ClassesListParams, value: string) => {
    setFilters(prev => ({
      ...prev,
      [key]: value || undefined,
      page: 1
    }))
  }

  const handleCreateClass = () => {
    setEditingClass(null)
    setForm({
      name: '',
      instructor_id: '',
      program: '',
      date: new Date().toISOString().split('T')[0],
      start_time: '09:00',
      end_time: '17:00',
      location: '',
      description: '',
      max_students: 30
    })
    setShowModal(true)
  }

  const handleEditClass = (cls: Class) => {
    setEditingClass(cls)
    setForm({
      name: cls.name,
      instructor_id: cls.instructor_id,
      program: cls.program,
      date: cls.date,
      start_time: cls.start_time,
      end_time: cls.end_time,
      location: cls.location,
      description: cls.description || '',
      max_students: cls.max_students || 30
    })
    setShowModal(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      if (editingClass) {
        await update_class(editingClass.id, form)
        setToast('Class updated successfully')
      } else {
        await create_class(form)
        setToast('Class created successfully')
      }
      setShowModal(false)
      loadClasses(filters)
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this class?')) return
    try {
      await delete_class(id)
      setToast('Class deleted successfully')
      loadClasses(filters)
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const columns: Column<Class>[] = [
    { key: 'class_number', header: 'Class #' },
    { key: 'name', header: 'Name' },
    { key: 'instructor_name', header: 'Instructor' },
    { key: 'program', header: 'Program' },
    { key: 'date', header: 'Date' },
    { key: 'start_time', header: 'Start Time' },
    { key: 'end_time', header: 'End Time' },
    { key: 'location', header: 'Location' },
    { key: 'enrolled_count', header: 'Enrolled' },
    { 
      key: 'attendance_taken', 
      header: 'Attendance Taken',
      render: (value) => value ? '✓' : '✗'
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Classes</h1>
        <p className="page-description">Manage class schedules and sessions</p>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input
            type="text"
            className="input"
            placeholder="Search classes..."
            value={filters.search || ''}
            onChange={(e) => handleFilterChange('search', e.target.value)}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Program</label>
          <input
            type="text"
            className="input"
            placeholder="Program name"
            value={filters.program || ''}
            onChange={(e) => handleFilterChange('program', e.target.value)}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Date From</label>
          <input
            type="date"
            className="input"
            value={filters.date_from || ''}
            onChange={(e) => handleFilterChange('date_from', e.target.value)}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Date To</label>
          <input
            type="date"
            className="input"
            value={filters.date_to || ''}
            onChange={(e) => handleFilterChange('date_to', e.target.value)}
          />
        </div>
        <button onClick={handleCreateClass} className="btn btn-primary">
          Add Class
        </button>
      </div>

      {loading ? (
        <div className="loading-state">Loading classes...</div>
      ) : error ? (
        <div className="error-message">Error: {error}</div>
      ) : (
        <DataTable data={classes} columns={columns} onRowSelect={handleEditClass} />
      )}

      {showModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">
                {editingClass ? 'Edit Class' : 'Add Class'}
              </h3>
              <button onClick={() => setShowModal(false)} className="modal-close">×</button>
            </div>
            <form onSubmit={handleSubmit} className="modal-body">
              <div className="form-group">
                <label className="form-label">Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.name}
                  onChange={(e) => setForm(prev => ({ ...prev, name: e.target.value }))}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Instructor ID</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.instructor_id}
                  onChange={(e) => setForm(prev => ({ ...prev, instructor_id: e.target.value }))}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Program</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.program}
                  onChange={(e) => setForm(prev => ({ ...prev, program: e.target.value }))}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Date</label>
                <input
                  type="date"
                  className="form-input"
                  value={form.date}
                  onChange={(e) => setForm(prev => ({ ...prev, date: e.target.value }))}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Start Time</label>
                <input
                  type="time"
                  className="form-input"
                  value={form.start_time}
                  onChange={(e) => setForm(prev => ({ ...prev, start_time: e.target.value }))}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">End Time</label>
                <input
                  type="time"
                  className="form-input"
                  value={form.end_time}
                  onChange={(e) => setForm(prev => ({ ...prev, end_time: e.target.value }))}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Location</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.location}
                  onChange={(e) => setForm(prev => ({ ...prev, location: e.target.value }))}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-input"
                  value={form.description}
                  onChange={(e) => setForm(prev => ({ ...prev, description: e.target.value }))}
                  rows={3}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Max Students</label>
                <input
                  type="number"
                  className="form-input"
                  value={form.max_students}
                  onChange={(e) => setForm(prev => ({ ...prev, max_students: Number(e.target.value) }))}
                  min={1}
                />
              </div>
              <div className="form-actions">
                <button type="button" onClick={() => setShowModal(false)} className="btn btn-secondary">
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingClass ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">
          {toast}
          <button onClick={() => setToast(null)} className="toast-close">×</button>
        </div>
      )}
    </div>
  )
}