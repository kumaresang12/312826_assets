import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_cohort, update_cohort } from '../api-client'
import type { CohortResponse, UpdateCohortRequest } from '../types'
import { COHORT_STATUS_OPTIONS } from '../types'

export default function CohortPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [cohort, setCohort] = useState<CohortResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editForm, setEditForm] = useState<UpdateCohortRequest>({})
  const [saving, setSaving] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

  useEffect(() => {
    if (id) {
      loadCohort()
    }
  }, [id])

  const loadCohort = async () => {
    if (!id) return
    try {
      const data = await get_cohort(id)
      setCohort(data)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleEdit = () => {
    if (!cohort) return
    setEditForm({
      name: cohort.name,
      description: cohort.description,
      status: cohort.status,
      enrollment_start: cohort.enrollment_start,
      enrollment_end: cohort.enrollment_end,
      capacity: cohort.capacity
    })
    setShowEditModal(true)
  }

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!id) return
    setSaving(true)
    try {
      const updated = await update_cohort(id, editForm)
      setCohort(updated)
      setShowEditModal(false)
      setToast('Cohort updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
      </div>
    )
  }

  if (error || !cohort) {
    return (
      <div className="empty-state">
        {error || 'Cohort not found'}
      </div>
    )
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Cohort Details</h1>
        <div style={{ display: 'flex', gap: 'var(--spacing-sm)' }}>
          <button className="btn btn-primary" onClick={handleEdit}>
            Edit
          </button>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>
            Back
          </button>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2>{cohort.name}</h2>
          <span className={`status-pill status-${cohort.status.toLowerCase()}`}>
            {cohort.status}
          </span>
        </div>
        <div className="card-body">
          <div className="grid grid-cols-2">
            <div>
              <h3 style={{ marginBottom: 'var(--spacing-md)' }}>Basic Information</h3>
              <p><strong>Description:</strong> {cohort.description}</p>
              <p><strong>Capacity:</strong> {cohort.capacity} students</p>
              <p><strong>Current Students:</strong> {cohort.student_count}</p>
            </div>
            <div>
              <h3 style={{ marginBottom: 'var(--spacing-md)' }}>Timeline</h3>
              <p><strong>Enrollment Start:</strong> {new Date(cohort.enrollment_start).toLocaleDateString()}</p>
              <p><strong>Enrollment End:</strong> {new Date(cohort.enrollment_end).toLocaleDateString()}</p>
              <p><strong>Created:</strong> {new Date(cohort.created_at).toLocaleDateString()}</p>
              <p><strong>Updated:</strong> {new Date(cohort.updated_at).toLocaleDateString()}</p>
            </div>
          </div>
        </div>
      </div>

      {showEditModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Edit Cohort</h3>
              <button onClick={() => setShowEditModal(false)} style={{ border: 'none', background: 'none' }}>×</button>
            </div>
            <form onSubmit={handleSaveEdit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.name || ''}
                    onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-textarea"
                    value={editForm.description || ''}
                    onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-select"
                    value={editForm.status || ''}
                    onChange={(e) => setEditForm({ ...editForm, status: e.target.value as any })}
                  >
                    <option value="">Select status</option>
                    {COHORT_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Enrollment Start</label>
                  <input
                    type="datetime-local"
                    className="form-input"
                    value={editForm.enrollment_start ? editForm.enrollment_start.slice(0, 16) : ''}
                    onChange={(e) => setEditForm({ ...editForm, enrollment_start: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Enrollment End</label>
                  <input
                    type="datetime-local"
                    className="form-input"
                    value={editForm.enrollment_end ? editForm.enrollment_end.slice(0, 16) : ''}
                    onChange={(e) => setEditForm({ ...editForm, enrollment_end: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Capacity</label>
                  <input
                    type="number"
                    className="form-input"
                    min="1"
                    value={editForm.capacity || ''}
                    onChange={(e) => setEditForm({ ...editForm, capacity: Number(e.target.value) })}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">
          {toast}
          <button onClick={() => setToast(null)} style={{ marginLeft: 'var(--spacing-sm)', border: 'none', background: 'none' }}>×</button>
        </div>
      )}
    </div>
  )
}