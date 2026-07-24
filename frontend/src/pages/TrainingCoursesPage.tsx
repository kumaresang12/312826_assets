import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { get_training_courses, create_training_course, update_training_course, delete_training_course } from '../api-client'
import DataTable from '../components/DataTable'
import type { TrainingCourseResponse, TrainingCourseRequest, TrainingCourseListParams } from '../types'
import { TRAINING_COURSE_STATUS_OPTIONS } from '../types'

export default function TrainingCoursesPage() {
  const navigate = useNavigate()
  const [courses, setCourses] = useState<TrainingCourseResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [filters, setFilters] = useState<TrainingCourseListParams>({})
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [editingCourse, setEditingCourse] = useState<TrainingCourseResponse | null>(null)
  const [form, setForm] = useState<TrainingCourseRequest>({
    name: '',
    description: '',
    category: '',
    duration_minutes: 60,
    status: 'ACTIVE'
  })
  const [statusDropdown, setStatusDropdown] = useState<string | null>(null)

  const loadData = async (params: TrainingCourseListParams) => {
    try {
      setLoading(true)
      setError(null)
      const response = await get_training_courses(params)
      setCourses(response.items)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData(filters)
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newCourse = await create_training_course(form)
      setCourses([...courses, newCourse])
      setShowCreateModal(false)
      setForm({
        name: '',
        description: '',
        category: '',
        duration_minutes: 60,
        status: 'ACTIVE'
      })
      setToast('Training course created successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const handleEdit = (course: TrainingCourseResponse) => {
    setEditingCourse(course)
    setForm({
      name: course.name,
      description: course.description,
      category: course.category,
      duration_minutes: course.duration_minutes,
      lms_course_id: course.lms_course_id,
      lms_url: course.lms_url,
      status: course.status
    })
  }

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingCourse) return
    try {
      const updatedCourse = await update_training_course(editingCourse.id, form)
      setCourses(courses.map(course => course.id === editingCourse.id ? updatedCourse : course))
      setEditingCourse(null)
      setToast('Training course updated successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this training course?')) return
    try {
      await delete_training_course(id)
      setCourses(courses.filter(course => course.id !== id))
      setToast('Training course deleted successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const handleStatusUpdate = async (course: TrainingCourseResponse, newStatus: string) => {
    try {
      const updatedCourse = await update_training_course(course.id, {
        ...course,
        status: newStatus as any
      })
      setCourses(courses.map(c => c.id === course.id ? updatedCourse : c))
      setStatusDropdown(null)
      setToast('Status updated successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const handleRefresh = () => {
    loadData(filters)
  }

  const columns = [
    {
      key: 'name' as keyof TrainingCourseResponse,
      header: 'Name'
    },
    {
      key: 'category' as keyof TrainingCourseResponse,
      header: 'Category'
    },
    {
      key: 'duration_minutes' as keyof TrainingCourseResponse,
      header: 'Duration (minutes)'
    },
    {
      key: 'status' as keyof TrainingCourseResponse,
      header: 'Status',
      render: (value: TrainingCourseResponse[keyof TrainingCourseResponse], row: TrainingCourseResponse) => (
        <div className="actions-dropdown">
          <span
            className={`pill pill-${String(value).toLowerCase()}`}
            onClick={() => setStatusDropdown(statusDropdown === row.id ? null : row.id)}
          >
            {String(value)}
          </span>
          {statusDropdown === row.id && (
            <div className="dropdown-content">
              {TRAINING_COURSE_STATUS_OPTIONS.map(status => (
                <button
                  key={status}
                  className="dropdown-item"
                  onClick={() => handleStatusUpdate(row, status)}
                >
                  {status}
                </button>
              ))}
            </div>
          )}
        </div>
      )
    },
    {
      key: 'lms_course_id' as keyof TrainingCourseResponse,
      header: 'LMS Course ID'
    },
    {
      key: 'id' as keyof TrainingCourseResponse,
      header: 'Actions',
      render: (value: TrainingCourseResponse[keyof TrainingCourseResponse], row: TrainingCourseResponse) => (
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-sm btn-secondary" onClick={() => navigate(`/training-courses/${row.id}`)}>
            Details
          </button>
          <button className="btn btn-sm btn-secondary" onClick={() => handleEdit(row)}>
            Edit
          </button>
          <button className="btn btn-sm btn-secondary" onClick={() => handleDelete(row.id)}>
            Delete
          </button>
        </div>
      )
    }
  ]

  return (
    <div>
      {toast && <div className="toast">{toast}</div>}
      
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Course Filters</h2>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button className="btn btn-secondary btn-sm" onClick={handleRefresh}>
              Refresh
            </button>
            <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
              + Add Course
            </button>
          </div>
        </div>
        <div className="card-body">
          <div className="filters">
            <div className="filter-group">
              <label className="filter-label">Category</label>
              <input
                type="text"
                className="input"
                placeholder="Filter by category"
                value={filters.category || ''}
                onChange={e => setFilters({ ...filters, category: e.target.value || undefined })}
              />
            </div>
            <div className="filter-group">
              <label className="filter-label">Status</label>
              <select
                className="select"
                value={filters.status || ''}
                onChange={e => setFilters({ ...filters, status: e.target.value as any || undefined })}
              >
                <option value="">All Statuses</option>
                {TRAINING_COURSE_STATUS_OPTIONS.map(status => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </select>
            </div>
            <div className="filter-group">
              <label className="filter-label">Search</label>
              <input
                type="text"
                className="input"
                placeholder="Search courses"
                value={filters.search || ''}
                onChange={e => setFilters({ ...filters, search: e.target.value || undefined })}
              />
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Training Courses</h2>
        </div>
        <div className="card-body">
          {loading ? (
            <div className="loading">Loading courses...</div>
          ) : error ? (
            <div className="error">Error: {error}</div>
          ) : (
            <DataTable data={courses} columns={columns} />
          )}
        </div>
      </div>

      {showCreateModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Create Training Course</h3>
              <button className="close-btn" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="form-group">
                <label className="form-label">Name *</label>
                <input
                  type="text"
                  className="input"
                  required
                  value={form.name}
                  onChange={e => setForm({ ...form, name: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="input"
                  value={form.description || ''}
                  onChange={e => setForm({ ...form, description: e.target.value || undefined })}
                  rows={3}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Category *</label>
                <input
                  type="text"
                  className="input"
                  required
                  value={form.category}
                  onChange={e => setForm({ ...form, category: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Duration (minutes) *</label>
                <input
                  type="number"
                  className="input"
                  required
                  min="1"
                  value={form.duration_minutes}
                  onChange={e => setForm({ ...form, duration_minutes: Number(e.target.value) })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">LMS Course ID</label>
                <input
                  type="text"
                  className="input"
                  value={form.lms_course_id || ''}
                  onChange={e => setForm({ ...form, lms_course_id: e.target.value || undefined })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">LMS URL</label>
                <input
                  type="url"
                  className="input"
                  value={form.lms_url || ''}
                  onChange={e => setForm({ ...form, lms_url: e.target.value || undefined })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Status *</label>
                <select
                  className="select"
                  required
                  value={form.status}
                  onChange={e => setForm({ ...form, status: e.target.value as any })}
                >
                  {TRAINING_COURSE_STATUS_OPTIONS.map(status => (
                    <option key={status} value={status}>{status}</option>
                  ))}
                </select>
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {editingCourse && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Edit Training Course</h3>
              <button className="close-btn" onClick={() => setEditingCourse(null)}>×</button>
            </div>
            <form onSubmit={handleUpdate}>
              <div className="form-group">
                <label className="form-label">Name *</label>
                <input
                  type="text"
                  className="input"
                  required
                  value={form.name}
                  onChange={e => setForm({ ...form, name: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="input"
                  value={form.description || ''}
                  onChange={e => setForm({ ...form, description: e.target.value || undefined })}
                  rows={3}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Category *</label>
                <input
                  type="text"
                  className="input"
                  required
                  value={form.category}
                  onChange={e => setForm({ ...form, category: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Duration (minutes) *</label>
                <input
                  type="number"
                  className="input"
                  required
                  min="1"
                  value={form.duration_minutes}
                  onChange={e => setForm({ ...form, duration_minutes: Number(e.target.value) })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">LMS Course ID</label>
                <input
                  type="text"
                  className="input"
                  value={form.lms_course_id || ''}
                  onChange={e => setForm({ ...form, lms_course_id: e.target.value || undefined })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">LMS URL</label>
                <input
                  type="url"
                  className="input"
                  value={form.lms_url || ''}
                  onChange={e => setForm({ ...form, lms_url: e.target.value || undefined })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Status *</label>
                <select
                  className="select"
                  required
                  value={form.status}
                  onChange={e => setForm({ ...form, status: e.target.value as any })}
                >
                  {TRAINING_COURSE_STATUS_OPTIONS.map(status => (
                    <option key={status} value={status}>{status}</option>
                  ))}
                </select>
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setEditingCourse(null)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}