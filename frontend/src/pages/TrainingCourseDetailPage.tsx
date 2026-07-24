import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_training_course, update_training_course } from '../api-client'
import type { TrainingCourseResponse, TrainingCourseRequest } from '../types'
import { TRAINING_COURSE_STATUS_OPTIONS } from '../types'

export default function TrainingCourseDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [course, setCourse] = useState<TrainingCourseResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [showEditModal, setShowEditModal] = useState(false)
  const [form, setForm] = useState<TrainingCourseRequest>({
    name: '',
    category: '',
    duration_minutes: 60,
    status: 'ACTIVE'
  })

  const loadData = async () => {
    if (!id) return
    try {
      setLoading(true)
      setError(null)
      const data = await get_training_course(id)
      setCourse(data)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [id])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleEdit = () => {
    if (!course) return
    setForm({
      name: course.name,
      description: course.description,
      category: course.category,
      duration_minutes: course.duration_minutes,
      lms_course_id: course.lms_course_id,
      lms_url: course.lms_url,
      status: course.status
    })
    setShowEditModal(true)
  }

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!course) return
    try {
      const updatedCourse = await update_training_course(course.id, form)
      setCourse(updatedCourse)
      setShowEditModal(false)
      setToast('Training course updated successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const handleBack = () => {
    navigate(-1)
  }

  if (loading) return <div className="loading">Loading training course...</div>
  if (error) return <div className="error">Error: {error}</div>
  if (!course) return <div className="empty-state">Training course not found</div>

  return (
    <div>
      {toast && <div className="toast">{toast}</div>}
      
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Training Course Details</h2>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button className="btn btn-secondary" onClick={handleBack}>
              Back
            </button>
            <button className="btn btn-primary" onClick={handleEdit}>
              Edit
            </button>
          </div>
        </div>
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-item">
              <div className="detail-label">ID</div>
              <div className="detail-value">{course.id}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Name</div>
              <div className="detail-value">{course.name}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Description</div>
              <div className="detail-value">{course.description || 'N/A'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Category</div>
              <div className="detail-value">{course.category}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Duration (minutes)</div>
              <div className="detail-value">{course.duration_minutes}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">LMS Course ID</div>
              <div className="detail-value">{course.lms_course_id || 'N/A'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">LMS URL</div>
              <div className="detail-value">
                {course.lms_url ? (
                  <a href={course.lms_url} target="_blank" rel="noopener noreferrer">
                    {course.lms_url}
                  </a>
                ) : 'N/A'}
              </div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Status</div>
              <div className="detail-value">
                <span className={`pill pill-${course.status.toLowerCase()}`}>
                  {course.status}
                </span>
              </div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Created At</div>
              <div className="detail-value">{new Date(course.created_at).toLocaleString()}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Updated At</div>
              <div className="detail-value">{new Date(course.updated_at).toLocaleString()}</div>
            </div>
          </div>
        </div>
      </div>

      {showEditModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Edit Training Course</h3>
              <button className="close-btn" onClick={() => setShowEditModal(false)}>×</button>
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
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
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