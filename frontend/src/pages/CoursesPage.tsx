import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { get_courses, create_course, update_course } from '../api-client'
import type { CourseResponse, CourseListParams, CreateCourseRequest, UpdateCourseRequest, CourseCategory, CourseLevel, CourseStatus } from '../types'
import { COURSE_CATEGORY_OPTIONS, COURSE_LEVEL_OPTIONS, COURSE_STATUS_OPTIONS } from '../types'
import DataTable, { Column } from '../components/DataTable'

export default function CoursesPage() {
  const navigate = useNavigate()
  const [courses, setCourses] = useState<CourseResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filters, setFilters] = useState<CourseListParams>({})
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editingCourse, setEditingCourse] = useState<CourseResponse | null>(null)
  const [createForm, setCreateForm] = useState<CreateCourseRequest>({
    name: '',
    code: '',
    description: '',
    category: 'mathematics',
    level: 'beginner',
    credits: 1,
    max_enrollment: undefined,
    prerequisites: [],
    schedule: {},
    instructor: ''
  })
  const [editForm, setEditForm] = useState<UpdateCourseRequest | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  const loadData = async (params: CourseListParams = {}) => {
    try {
      setLoading(true)
      const data = await get_courses(params)
      setCourses(data.items)
      setError(null)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData(filters)
  }, [filters])

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newCourse = await create_course(createForm)
      setCourses(prev => [newCourse, ...prev])
      setShowCreateModal(false)
      setCreateForm({
        name: '',
        code: '',
        description: '',
        category: 'mathematics',
        level: 'beginner',
        credits: 1,
        max_enrollment: undefined,
        prerequisites: [],
        schedule: {},
        instructor: ''
      })
      setToast('Course created successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingCourse || !editForm) return
    try {
      const updatedCourse = await update_course(editingCourse.id, editForm)
      setCourses(prev => prev.map(c => c.id === editingCourse.id ? updatedCourse : c))
      setShowEditModal(false)
      setEditingCourse(null)
      setEditForm(null)
      setToast('Course updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleStatusUpdate = async (id: string, status: CourseStatus) => {
    try {
      const updatedCourse = await update_course(id, { status })
      setCourses(prev => prev.map(c => c.id === id ? updatedCourse : c))
      setToast('Status updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const openEditModal = (course: CourseResponse) => {
    setEditingCourse(course)
    setEditForm({
      name: course.name,
      description: course.description || '',
      category: course.category,
      level: course.level,
      credits: course.credits,
      max_enrollment: course.max_enrollment || undefined,
      prerequisites: course.prerequisites,
      schedule: course.schedule || {},
      instructor: course.instructor || '',
      status: course.status
    })
    setShowEditModal(true)
  }

  const columns: Column<CourseResponse>[] = [
    {
      key: 'code',
      header: 'Code',
      render: (value) => <span className="monospace">{String(value)}</span>
    },
    { key: 'name', header: 'Name' },
    {
      key: 'category',
      header: 'Category',
      render: (value) => <span className={`status-pill status-active`}>{String(value)}</span>
    },
    {
      key: 'level',
      header: 'Level',
      render: (value) => <span className={`status-pill status-pending`}>{String(value)}</span>
    },
    { key: 'credits', header: 'Credits' },
    {
      key: 'current_enrollment',
      header: 'Enrollment',
      render: (value, row) => `${value}${row.max_enrollment ? `/${row.max_enrollment}` : ''}`
    },
    {
      key: 'status',
      header: 'Status',
      render: (value, row) => (
        <select
          className={`status-pill status-${value}`}
          value={String(value)}
          onChange={(e) => handleStatusUpdate(row.id, e.target.value as CourseStatus)}
        >
          {COURSE_STATUS_OPTIONS.map(status => (
            <option key={status} value={status}>{status}</option>
          ))}
        </select>
      )
    },
    { key: 'instructor', header: 'Instructor', render: (value) => value || 'TBD' },
    {
      key: 'id',
      header: 'Actions',
      render: (value, row) => (
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button onClick={() => openEditModal(row)} className="icon-button">✏️</button>
          <button onClick={() => navigate(`/courses/${value}`)} className="button button-secondary">Details</button>
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Courses</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button onClick={() => loadData(filters)} className="button button-secondary">🔄 Refresh</button>
          <button onClick={() => setShowCreateModal(true)} className="button button-primary">+ Add Course</button>
        </div>
      </div>

      <div className="filter-bar">
        <div className="form-group">
          <input
            type="text"
            placeholder="Search by name or code"
            className="form-input"
            value={filters.search || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value || undefined }))}
          />
        </div>
        <div className="form-group">
          <select
            className="form-select"
            value={filters.category || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, category: e.target.value as CourseCategory || undefined }))}
          >
            <option value="">All Categories</option>
            {COURSE_CATEGORY_OPTIONS.map(category => (
              <option key={category} value={category}>{category}</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <select
            className="form-select"
            value={filters.level || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, level: e.target.value as CourseLevel || undefined }))}
          >
            <option value="">All Levels</option>
            {COURSE_LEVEL_OPTIONS.map(level => (
              <option key={level} value={level}>{level}</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <select
            className="form-select"
            value={filters.status || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value as CourseStatus || undefined }))}
          >
            <option value="">All Statuses</option>
            {COURSE_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
        <div className="checkbox">
          <input
            type="checkbox"
            checked={filters.available_only || false}
            onChange={(e) => setFilters(prev => ({ ...prev, available_only: e.target.checked || undefined }))}
          />
          <label>Available only</label>
        </div>
      </div>

      {error && (
        <div className="card">
          <div className="card-content">
            <p style={{ color: 'var(--error)' }}>Error: {error}</p>
          </div>
        </div>
      )}

      <DataTable
        data={courses}
        columns={columns}
        loading={loading}
        emptyMessage="No courses found"
      />

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add New Course</h2>
              <button onClick={() => setShowCreateModal(false)} className="modal-close">×</button>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="modal-body">
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Name *</label>
                    <input
                      type="text"
                      required
                      className="form-input"
                      value={createForm.name}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, name: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Code *</label>
                    <input
                      type="text"
                      required
                      className="form-input"
                      value={createForm.code}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, code: e.target.value }))}
                    />
                  </div>
                </div>
                <div className="form-group form-full">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-textarea"
                    value={createForm.description || ''}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, description: e.target.value }))}
                  />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Category *</label>
                    <select
                      required
                      className="form-select"
                      value={createForm.category}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, category: e.target.value as CourseCategory }))}
                    >
                      {COURSE_CATEGORY_OPTIONS.map(category => (
                        <option key={category} value={category}>{category}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Level *</label>
                    <select
                      required
                      className="form-select"
                      value={createForm.level}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, level: e.target.value as CourseLevel }))}
                    >
                      {COURSE_LEVEL_OPTIONS.map(level => (
                        <option key={level} value={level}>{level}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Credits *</label>
                    <input
                      type="number"
                      required
                      min="1"
                      max="10"
                      className="form-input"
                      value={createForm.credits}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, credits: Number(e.target.value) }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Max Enrollment</label>
                    <input
                      type="number"
                      min="1"
                      className="form-input"
                      value={createForm.max_enrollment || ''}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, max_enrollment: e.target.value ? Number(e.target.value) : undefined }))}
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Instructor</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.instructor || ''}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, instructor: e.target.value }))}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" onClick={() => setShowCreateModal(false)} className="button button-secondary">Cancel</button>
                <button type="submit" className="button button-primary">Create Course</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && editForm && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Course</h2>
              <button onClick={() => setShowEditModal(false)} className="modal-close">×</button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Name</label>
                    <input
                      type="text"
                      className="form-input"
                      value={editForm.name || ''}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, name: e.target.value } : null)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select
                      className="form-select"
                      value={editForm.status || ''}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, status: e.target.value as CourseStatus } : null)}
                    >
                      {COURSE_STATUS_OPTIONS.map(status => (
                        <option key={status} value={status}>{status}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="form-group form-full">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-textarea"
                    value={editForm.description || ''}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, description: e.target.value } : null)}
                  />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Category</label>
                    <select
                      className="form-select"
                      value={editForm.category || ''}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, category: e.target.value as CourseCategory } : null)}
                    >
                      {COURSE_CATEGORY_OPTIONS.map(category => (
                        <option key={category} value={category}>{category}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Level</label>
                    <select
                      className="form-select"
                      value={editForm.level || ''}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, level: e.target.value as CourseLevel } : null)}
                    >
                      {COURSE_LEVEL_OPTIONS.map(level => (
                        <option key={level} value={level}>{level}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Credits</label>
                    <input
                      type="number"
                      min="1"
                      max="10"
                      className="form-input"
                      value={editForm.credits || ''}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, credits: Number(e.target.value) } : null)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Max Enrollment</label>
                    <input
                      type="number"
                      min="1"
                      className="form-input"
                      value={editForm.max_enrollment || ''}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, max_enrollment: e.target.value ? Number(e.target.value) : undefined } : null)}
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Instructor</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.instructor || ''}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, instructor: e.target.value } : null)}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" onClick={() => setShowEditModal(false)} className="button button-secondary">Cancel</button>
                <button type="submit" className="button button-primary">Update Course</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast toast-success">
          {toast}
          <button onClick={() => setToast(null)} style={{ marginLeft: 'auto', background: 'none', border: 'none' }}>×</button>
        </div>
      )}
    </div>
  )
}