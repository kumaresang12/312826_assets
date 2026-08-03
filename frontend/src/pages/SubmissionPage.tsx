import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_submission, get_submission_notes, update_submission } from '../api-client'
import { STATUS_OPTIONS, ENROLLMENT_TERM_OPTIONS } from '../types'
import NotesPage from './NotesPage'
import type { SubmissionResponse, NoteResponse, UpdateSubmissionRequest } from '../types'

export default function SubmissionPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [submission, setSubmission] = useState<SubmissionResponse | null>(null)
  const [notes, setNotes] = useState<NoteResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [showEditModal, setShowEditModal] = useState(false)
  const [showNoteModal, setShowNoteModal] = useState(false)
  const [editForm, setEditForm] = useState<UpdateSubmissionRequest | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  useEffect(() => {
    if (!id) return
    loadData()
  }, [id])

  const loadData = async () => {
    if (!id) return
    
    try {
      setLoading(true)
      const [submissionData, notesData] = await Promise.all([
        get_submission(id),
        get_submission_notes(id)
      ])
      setSubmission(submissionData)
      setNotes(notesData)
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleEdit = () => {
    if (!submission) return
    setEditForm({
      first_name: submission.first_name,
      last_name: submission.last_name,
      date_of_birth: submission.date_of_birth,
      email: submission.email,
      phone: submission.phone,
      program_interest: submission.program_interest,
      enrollment_term: submission.enrollment_term,
      status: submission.status
    })
    setShowEditModal(true)
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editForm || !id) return

    try {
      const updated = await update_submission(id, editForm)
      setSubmission(updated)
      setShowEditModal(false)
      setEditForm(null)
      setToast('Submission updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleNoteAdded = (note: NoteResponse) => {
    setNotes(prev => [note, ...prev])
    setShowNoteModal(false)
    setToast('Note added successfully')
  }

  if (loading) {
    return (
      <div className="page">
        <div style={{ textAlign: 'center', padding: '3rem' }}>
          <span className="loading-spinner" />
        </div>
      </div>
    )
  }

  if (!submission) {
    return (
      <div className="page">
        <div className="empty-state">
          <div className="empty-state-title">Submission not found</div>
          <button onClick={() => navigate('/submissions')} className="btn btn-primary">
            Back to Submissions
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="page">
      {toast && (
        <div className={`toast ${toast.includes('successfully') ? 'success' : 'error'}`}>
          {toast}
        </div>
      )}
      
      <div className="page-header">
        <h1 className="page-title">{submission.first_name} {submission.last_name}</h1>
        <p className="page-subtitle">Application Details</p>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <button onClick={() => navigate(-1)} className="btn btn-secondary">
            Back to List
          </button>
          <button onClick={handleEdit} className="btn btn-primary">
            Edit Submission
          </button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '2rem' }}>
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Submission Information</h2>
          </div>
          <div className="card-body">
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div>
                <strong>First Name:</strong> {submission.first_name}
              </div>
              <div>
                <strong>Last Name:</strong> {submission.last_name}
              </div>
              <div>
                <strong>Date of Birth:</strong> {new Date(submission.date_of_birth).toLocaleDateString()}
              </div>
              <div>
                <strong>Email:</strong> {submission.email}
              </div>
              <div>
                <strong>Phone:</strong> {submission.phone}
              </div>
              <div>
                <strong>Status:</strong>{' '}
                <span className={`status-pill status-${submission.status}`}>
                  {submission.status}
                </span>
              </div>
            </div>
            <div style={{ marginTop: '1rem' }}>
              <div>
                <strong>Program Interest:</strong> {submission.program_interest}
              </div>
              <div>
                <strong>Enrollment Term:</strong>{' '}
                {submission.enrollment_term.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
              </div>
              <div>
                <strong>Created:</strong> {new Date(submission.created_at).toLocaleString()}
              </div>
              <div>
                <strong>Last Updated:</strong> {new Date(submission.updated_at).toLocaleString()}
              </div>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2 className="card-title">Notes</h2>
            <button onClick={() => setShowNoteModal(true)} className="btn btn-primary">
              Add Note
            </button>
          </div>
          <div className="card-body">
            {notes.length === 0 ? (
              <div className="empty-state">
                <div className="empty-state-title">No notes yet</div>
                <div>Add a note to track this submission.</div>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {notes.map(note => (
                  <div key={note.id} style={{ padding: '1rem', background: 'var(--color-gray-50)', borderRadius: '6px' }}>
                    <div style={{ fontSize: '0.875rem', color: 'var(--color-gray-600)', marginBottom: '0.5rem' }}>
                      <strong>{note.author_name}</strong> • {new Date(note.created_at).toLocaleString()}
                    </div>
                    <div>{note.content}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {showEditModal && editForm && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Edit Submission</h2>
              <button onClick={() => setShowEditModal(false)} className="modal-close">&times;</button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form">
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                    <div className="form-group">
                      <label className="form-label">First Name</label>
                      <input
                        type="text"
                        className="input"
                        value={editForm.first_name || ''}
                        onChange={(e) => setEditForm({ ...editForm, first_name: e.target.value })}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Last Name</label>
                      <input
                        type="text"
                        className="input"
                        value={editForm.last_name || ''}
                        onChange={(e) => setEditForm({ ...editForm, last_name: e.target.value })}
                        required
                      />
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Date of Birth</label>
                    <input
                      type="date"
                      className="input"
                      value={editForm.date_of_birth || ''}
                      onChange={(e) => setEditForm({ ...editForm, date_of_birth: e.target.value })}
                      required
                    />
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                    <div className="form-group">
                      <label className="form-label">Email</label>
                      <input
                        type="email"
                        className="input"
                        value={editForm.email || ''}
                        onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Phone</label>
                      <input
                        type="tel"
                        className="input"
                        value={editForm.phone || ''}
                        onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                        required
                      />
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Program Interest</label>
                    <input
                      type="text"
                      className="input"
                      value={editForm.program_interest || ''}
                      onChange={(e) => setEditForm({ ...editForm, program_interest: e.target.value })}
                      required
                    />
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                    <div className="form-group">
                      <label className="form-label">Enrollment Term</label>
                      <select
                        className="select"
                        value={editForm.enrollment_term || ''}
                        onChange={(e) => setEditForm({ ...editForm, enrollment_term: e.target.value as any })}
                        required
                      >
                        {ENROLLMENT_TERM_OPTIONS.map(term => (
                          <option key={term} value={term}>
                            {term.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Status</label>
                      <select
                        className="select"
                        value={editForm.status || ''}
                        onChange={(e) => setEditForm({ ...editForm, status: e.target.value as any })}
                        required
                      >
                        {STATUS_OPTIONS.map(status => (
                          <option key={status} value={status}>{status}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" onClick={() => setShowEditModal(false)} className="btn btn-secondary">
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showNoteModal && (
        <NotesPage
          submissionId={submission.id}
          onComplete={handleNoteAdded}
          onCancel={() => setShowNoteModal(false)}
        />
      )}
    </div>
  )
}