import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_document, reject_document } from '../api-client'
import type { DocumentResponse } from '../types'

export default function RejectPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [document, setDocument] = useState<DocumentResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [rejecting, setRejecting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [rejectionReason, setRejectionReason] = useState('')
  const [showRejectModal, setShowRejectModal] = useState(false)

  useEffect(() => {
    if (!id) {
      navigate('/documents')
      return
    }

    const loadDocument = async () => {
      try {
        setLoading(true)
        setError(null)
        const doc = await get_document(id)
        setDocument(doc)
      } catch (err) {
        setError((err as Error).message)
      } finally {
        setLoading(false)
      }
    }

    loadDocument()
  }, [id, navigate])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleReject = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!document || !rejectionReason.trim()) return

    try {
      setRejecting(true)
      const updatedDoc = await reject_document(document.id, { rejection_reason: rejectionReason })
      setDocument(updatedDoc)
      setToast('Document rejected successfully')
      setShowRejectModal(false)
      setRejectionReason('')
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setRejecting(false)
    }
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString()
  }

  const formatFileSize = (bytes: number) => {
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    if (bytes === 0) return '0 Bytes'
    const i = Math.floor(Math.log(bytes) / Math.log(1024))
    return Math.round(bytes / Math.pow(1024, i) * 100) / 100 + ' ' + sizes[i]
  }

  if (loading) {
    return <div className="loading">Loading document...</div>
  }

  if (error) {
    return <div className="error">{error}</div>
  }

  if (!document) {
    return <div className="error">Document not found</div>
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Reject Document</h1>
        <p className="page-subtitle">Review and reject document: {document.filename}</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Document Details</h2>
        </div>
        <div className="card-content">
          <div className="grid grid-2">
            <div className="form-group">
              <label className="form-label">Filename</label>
              <div>{document.filename}</div>
            </div>
            <div className="form-group">
              <label className="form-label">Type</label>
              <span className={`type-badge type-${document.type}`}>
                {document.type}
              </span>
            </div>
            <div className="form-group">
              <label className="form-label">Status</label>
              <span className={`status-badge status-${document.status}`}>
                {document.status}
              </span>
            </div>
            <div className="form-group">
              <label className="form-label">File Size</label>
              <div>{formatFileSize(document.file_size)}</div>
            </div>
            <div className="form-group">
              <label className="form-label">MIME Type</label>
              <div>{document.mime_type}</div>
            </div>
            <div className="form-group">
              <label className="form-label">Uploaded</label>
              <div>{formatDate(document.uploaded_at)}</div>
            </div>
          </div>

          {document.description && (
            <div className="form-group">
              <label className="form-label">Description</label>
              <div>{document.description}</div>
            </div>
          )}

          {document.rejection_reason && (
            <div className="form-group">
              <label className="form-label">Previous Rejection Reason</label>
              <div style={{ color: 'var(--danger-color)' }}>{document.rejection_reason}</div>
            </div>
          )}

          <div className="actions" style={{ marginTop: 'var(--spacing-lg)' }}>
            <button
              className="btn btn-secondary"
              onClick={() => navigate('/documents')}
            >
              Back to Documents
            </button>
            {(document.status === 'pending' || document.status === 'processing') && (
              <button
                className="btn btn-danger"
                onClick={() => setShowRejectModal(true)}
              >
                Reject Document
              </button>
            )}
          </div>
        </div>
      </div>

      {showRejectModal && (
        <div className="modal-overlay" onClick={() => setShowRejectModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Reject Document</h2>
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => setShowRejectModal(false)}
              >
                ×
              </button>
            </div>
            <form onSubmit={handleReject}>
              <div className="modal-content">
                <div className="form-group">
                  <label className="form-label">Rejection Reason *</label>
                  <textarea
                    className="form-textarea"
                    required
                    maxLength={500}
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    placeholder="Please provide a clear reason for rejection..."
                    style={{ minHeight: '100px' }}
                  />
                  <small style={{ color: 'var(--text-secondary)' }}>
                    {rejectionReason.length}/500 characters
                  </small>
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowRejectModal(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-danger"
                  disabled={!rejectionReason.trim() || rejecting}
                >
                  {rejecting ? 'Rejecting...' : 'Reject Document'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">
          {toast}
        </div>
      )}
    </div>
  )
}