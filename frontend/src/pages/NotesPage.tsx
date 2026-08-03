import { useState } from 'react'
import { create_note } from '../api-client'
import type { CreateNoteRequest } from '../types'

interface NotesPageProps {
  submissionId: string;
  onComplete: (note: any) => void;
  onCancel: () => void;
}

export default function NotesPage({ submissionId, onComplete, onCancel }: NotesPageProps) {
  const [content, setContent] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!content.trim()) return

    setLoading(true)
    setError('')

    try {
      const request: CreateNoteRequest = {
        submission_id: submissionId,
        content: content.trim()
      }
      const note = await create_note(request)
      onComplete(note)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="modal-overlay">
      <div className="modal">
        <div className="modal-header">
          <h2 className="modal-title">Add Note</h2>
          <button onClick={onCancel} className="modal-close">&times;</button>
        </div>
        
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            {error && (
              <div className="toast error" style={{ position: 'relative', marginBottom: '1rem' }}>
                {error}
              </div>
            )}
            
            <div className="form-group">
              <label className="form-label">
                Note Content <span className="form-required">*</span>
              </label>
              <textarea
                className="textarea"
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Add your note here..."
                rows={5}
                maxLength={2000}
                required
                style={{ width: '100%' }}
              />
              <div style={{ fontSize: '0.75rem', color: 'var(--color-gray-500)', textAlign: 'right' }}>
                {content.length}/2000
              </div>
            </div>
          </div>
          
          <div className="modal-footer">
            <button type="button" onClick={onCancel} className="btn btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={loading || !content.trim()} className="btn btn-primary">
              {loading ? <span className="loading-spinner" /> : 'Add Note'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}