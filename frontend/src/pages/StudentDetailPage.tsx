import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_student, update_student, verify_student_email } from '../api-client'
import type { StudentResponse, UpdateStudentRequest } from '../types'
import { STUDENT_STATUS_OPTIONS } from '../types'

export default function StudentDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [student, setStudent] = useState<StudentResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editForm, setEditForm] = useState<UpdateStudentRequest | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [verifying, setVerifying] = useState(false)

  const loadStudent = async () => {
    if (!id) return
    try {
      setLoading(true)
      const data = await get_student(id)
      setStudent(data)
      setError(null)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadStudent()
  }, [id])

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!student || !editForm) return
    try {
      const updatedStudent = await update_student(student.id, editForm)
      setStudent(updatedStudent)
      setShowEditModal(false)
      setEditForm(null)
      setToast('Student updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleVerifyEmail = async () => {
    if (!student) return
    setVerifying(true)
    try {
      await verify_student_email(student.id)
      setToast('Verification email sent')
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setVerifying(false)
    }
  }

  const openEditModal = () => {
    if (!student) return
    setEditForm({
      first_name: student.first_name,
      last_name: student.last_name,
      phone: student.phone || '',
      date_of_birth: student.date_of_birth || '',
      address: student.address || '',
      emergency_contact_name: student.emergency_contact_name || '',
      emergency_contact_phone: student.emergency_contact_phone || '',
      learning_preferences: student.learning_preferences || {},
      accessibility_needs: student.accessibility_needs || {},
      status: student.status
    })
    setShowEditModal(true)
  }

  if (loading) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Student Details</h1>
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

  if (error || !student) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Student Details</h1>
          <button onClick={() => navigate(-1)} className="button button-secondary">← Back</button>
        </div>
        <div className="card">
          <div className="card-content">
            <p style={{ color: 'var(--error)' }}>Error: {error || 'Student not found'}</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">{student.first_name} {student.last_name}</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button onClick={() => navigate(-1)} className="button button-secondary">← Back</button>
          <button onClick={openEditModal} className="button button-secondary">Edit</button>
          <button
            onClick={handleVerifyEmail}
            disabled={verifying}
            className="button button-primary"
          >
            {verifying ? 'Sending...' : 'Send Verification Email'}
          </button>
        </div>
      </div>

      <div className="detail-grid">
        <div className="detail-section">
          <h3>Basic Information</h3>
          <div className="detail-field">
            <div className="detail-label">Student Number</div>
            <div className="detail-value monospace">{student.student_number}</div>
          </div>
          <div className="detail-field">
            <div className="detail-label">Email</div>
            <div className="detail-value">{student.email}</div>
          </div>
          <div className="detail-field">
            <div className="detail-label">Phone</div>
            <div className="detail-value">{student.phone || 'Not provided'}</div>
          </div>
          <div className="detail-field">
            <div className="detail-label">Date of Birth</div>
            <div className="detail-value">{student.date_of_birth || 'Not provided'}</div>
          </div>
          <div className="detail-field">
            <div className="detail-label">Address</div>
            <div className="detail-value">{student.address || 'Not provided'}</div>
          </div>
        </div>

        <div className="detail-section">
          <h3>Status & Progress</h3>
          <div className="detail-field">
            <div className="detail-label">Status</div>
            <div className="detail-value">
              <span className={`status-pill status-${student.status}`}>{student.status}</span>
            </div>
          </div>
          <div className="detail-field">
            <div className="detail-label">Enrollment Status</div>
            <div className="detail-value">
              <span className={`status-pill status-${student.enrollment_status}`}>{student.enrollment_status}</span>
            </div>
          </div>
          <div className="detail-field">
            <div className="detail-label">Email Verified</div>
            <div className="detail-value">{student.email_verified ? 'Yes' : 'No'}</div>
          </div>
          <div className="detail-field">
            <div className="detail-label">Profile Completion</div>
            <div className="detail-value">
              <div className="progress-bar">
                <div className="progress-fill" style={{ width: `${student.profile_completion_percentage}%` }}></div>
              </div>
              <div className="progress-text">{student.profile_completion_percentage}%</div>
            </div>
          </div>
        </div>

        <div className="detail-section">
          <h3>Emergency Contact</h3>
          <div className="detail-field">
            <div className="detail-label">Contact Name</div>
            <div className="detail-value">{student.emergency_contact_name || 'Not provided'}</div>
          </div>
          <div className="detail-field">
            <div className="detail-label">Contact Phone</div>
            <div className="detail-value">{student.emergency_contact_phone || 'Not provided'}</div>
          </div>
        </div>

        <div className="detail-section">
          <h3>Preferences & Needs</h3>
          <div className="detail-field">
            <div className="detail-label">Learning Preferences</div>
            <div className="detail-value">
              {student.learning_preferences ? (
                <pre>{JSON.stringify(student.learning_preferences, null, 2)}</pre>
              ) : (
                'Not provided'
              )}
            </div>
          </div>
          <div className="detail-field">
            <div className="detail-label">Accessibility Needs</div>
            <div className="detail-value">
              {student.accessibility_needs ? (
                <pre>{JSON.stringify(student.accessibility_needs, null, 2)}</pre>
              ) : (
                'Not provided'
              )}
            </div>
          </div>
        </div>

        <div className="detail-section">
          <h3>Timestamps</h3>
          <div className="detail-field">
            <div className="detail-label">Created</div>
            <div className="detail-value">{new Date(student.created_at).toLocaleString()}</div>
          </div>
          <div className="detail-field">
            <div className="detail-label">Updated</div>
            <div className="detail-value">{new Date(student.updated_at).toLocaleString()}</div>
          </div>
        </div>
      </div>

      {showEditModal && editForm && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Student</h2>
              <button onClick={() => setShowEditModal(false)} className="modal-close">×</button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">First Name</label>
                    <input
                      type="text"
                      className="form-input"
                      value={editForm.first_name || ''}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, first_name: e.target.value } : null)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Last Name</label>
                    <input
                      type="text"
                      className="form-input"
                      value={editForm.last_name || ''}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, last_name: e.target.value } : null)}
                    />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Phone</label>
                    <input
                      type="tel"
                      className="form-input"
                      value={editForm.phone || ''}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, phone: e.target.value } : null)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Date of Birth</label>
                    <input
                      type="date"
                      className="form-input"
                      value={editForm.date_of_birth || ''}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, date_of_birth: e.target.value } : null)}
                    />
                  </div>
                </div>
                <div className="form-group form-full">
                  <label className="form-label">Address</label>
                  <textarea
                    className="form-textarea"
                    value={editForm.address || ''}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, address: e.target.value } : null)}
                  />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Emergency Contact Name</label>
                    <input
                      type="text"
                      className="form-input"
                      value={editForm.emergency_contact_name || ''}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, emergency_contact_name: e.target.value } : null)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Emergency Contact Phone</label>
                    <input
                      type="tel"
                      className="form-input"
                      value={editForm.emergency_contact_phone || ''}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, emergency_contact_phone: e.target.value } : null)}
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-select"
                    value={editForm.status || ''}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, status: e.target.value as any } : null)}
                  >
                    {STUDENT_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Learning Preferences (JSON)</label>
                    <textarea
                      className="form-textarea"
                      value={editForm.learning_preferences ? JSON.stringify(editForm.learning_preferences, null, 2) : ''}
                      onChange={(e) => {
                        try {
                          const parsed = e.target.value ? JSON.parse(e.target.value) : {}
                          setEditForm(prev => prev ? { ...prev, learning_preferences: parsed } : null)
                        } catch {}
                      }}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Accessibility Needs (JSON)</label>
                    <textarea
                      className="form-textarea"
                      value={editForm.accessibility_needs ? JSON.stringify(editForm.accessibility_needs, null, 2) : ''}
                      onChange={(e) => {
                        try {
                          const parsed = e.target.value ? JSON.parse(e.target.value) : {}
                          setEditForm(prev => prev ? { ...prev, accessibility_needs: parsed } : null)
                        } catch {}
                      }}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" onClick={() => setShowEditModal(false)} className="button button-secondary">Cancel</button>
                <button type="submit" className="button button-primary">Update Student</button>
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