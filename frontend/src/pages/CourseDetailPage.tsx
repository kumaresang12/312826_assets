import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_course, update_course } from '../api-client'
import type { CourseResponse, UpdateCourseRequest, CourseCategory, CourseLevel, CourseStatus } from '../types'
import { COURSE_CATEGORY_OPTIONS, COURSE_LEVEL_OPTIONS, COURSE_STATUS_OPTIONS } from '../types'

export default function CourseDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [course, setCourse] = useState<CourseResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editForm, setEditForm] = useState<UpdateCourseRequest | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  const loadCourse = async () => {
    if (!id) return
    try {
      setLoading(true)
      const data = await get_course(id)
      setCourse(data)
      setError(null)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadCourse()
  }, [id])

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!course || !editForm) return
    try {
      const updatedCourse = await update_course(course.id, editForm)
      setCourse(updatedCourse)
      setShowEditModal(false)
      setEditForm(null)
      setToast('Course updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const openEditModal = () => {
    if (!course) return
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

  if (loading) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Course Details</h1>
          <button onClick={() => navigate(-1)} className="button button-secondary">← Back</button>
        </div>
        <div className="detail-grid">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="detail-section">
              <div className="loading-skeleton skeleton-row"></div>
              <div className="loading-skeleton skeleton-row"></div>
              <div className="loading-skeleton skeleton-row"></div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  if (error || !course) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Course Details</h1>
          <button onClick={() => navigate(-1)} className="button button-secondary">← Back</button>
        </div>
        <div className="card">
          <div className="card-content">
            <p style={{ color: 'var(--error)' }}>Error: {error || 'Course not found'}</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">{course.name} ({course.code})</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button onClick={() => navigate(-1)} className="button button-secondary">← Back</button>
          <button onClick={openEditModal} className="button button-primary">Edit</button>
        </div>
      </div>

      <div className="detail-grid">
        <div className="detail-section">
          <h3>Basic Information</h3>
          <div className="detail-field">
            <div className="detail-label">Course Code</div>
            <div className="detail-value monospace">{course.code}</div>
          </div>
          <div className="detail-field">
            <div className="detail-label">Name</div>
            <div className="detail-value">{course.name}</div>
          </div>
          <div className="detail-field">
            <div className="detail-label">Description</div>
            <div className="detail-value">{course.description || 'No description provided'}</div>
          </div>
          <div className="detail-field">
            <div className="detail-label">Category</div>
            <div className="detail-value">
              <span className={`status-pill status-active`}>{course.category}</span>
            </div>
          </div>
          <div className="detail-field">
            <div className="detail-label">Level</div>
            <div className="detail-value">
              <span className={`status-pill status-pending`}>{course.level}</span>
            </div>
          </div>
          <div className="detail-field">
            <div className="detail-label">Credits</div>
            <div className="detail-value">{course.credits}</div>
          </div>
        </div>

        <div className="detail-section">
          <h3>Enrollment & Status</h3>
          <div className="detail-field">
            <div className="detail-label">Status</div>
            <div className="detail-value">
              <span className={`status-pill status-${course.status}`}>{course.status}</span>
            </div>
          </div>
          <div className="detail-field">
            <div className="detail-label">Current Enrollment</div>
            <div className="detail-value">{course.current_enrollment}</div>
          </div>
          <div className="detail-field">
            <div className="detail-label">Max Enrollment</div>
            <div className="detail-value">{course.max_enrollment || 'Unlimited'}</div>
          </div>
          <div className="detail-field">
            <div className="detail-label">Availability</div>
            <div className="detail-value">
              {course.max_enrollment && course.current_enrollment >= course.max_enrollment ? 'Full' : 'Available'}
            </div>
          </div>
        </div>

        <div className="detail-section">
          <h3>Instructor & Schedule</h3>
          <div className="detail-field">
            <div className="detail-label">Instructor</div>
            <div className="detail-value">{course.instructor || 'TBD'}</div>
          </div>
          <div className="detail-field">
            <div className="detail-label">Schedule</div>
            <div className="detail-value">
              {course.schedule ? (
                <pre>{JSON.stringify(course.schedule, null, 2)}</pre>
              ) : (
                'Not scheduled'
              )}
            </div>
          </div>
        </div>

        <div className="detail-section">
          <h3>Prerequisites</h3>
          <div className="detail-field">
            <div className="detail-label">Prerequisites</div>
            <div className="detail-value">
              {course.prerequisites.length > 0 ? (
                <ul>
                  {course.prerequisites.map((prereq, index) => (
                    <li key={index}>{prereq}</li>
                  ))}
                </ul>
              ) : (
                'No prerequisites'
              )}
            </div>
          </div>
        </div>

        <div className="detail-section">
          <h3>Timestamps</h3>
          <div className="detail-field">
            <div className="detail-label">Created</div>
            <div className="detail-value">{new Date(course.created_at).toLocaleString()}</div>
          </div>
          <div className="detail-field">
            <div className="detail-label">Updated</div>
            <div className="detail-value">{new Date(course.updated_at).toLocaleString()}</div>
          </div>
        </div>
      </div>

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
                <div className="form-group">
                  <label className="form-label">Schedule (JSON)</label>
                  <textarea
                    className="form-textarea"
                    value={editForm.schedule ? JSON.stringify(editForm.schedule, null, 2) : ''}
                    onChange={(e) => {
                      try {
                        const parsed = e.target.value ? JSON.parse(e.target.value) : {}
                        setEditForm(prev => prev ? { ...prev, schedule: parsed } : null)
                      } catch {}
                    }}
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