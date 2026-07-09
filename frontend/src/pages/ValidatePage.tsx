import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_document, validate_document } from '../api-client'
import type { DocumentResponse } from '../types'

export default function ValidatePage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [document, setDocument] = useState<DocumentResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [form, setForm] = useState({
    validation_status: 'valid' as 'valid' | 'invalid',
    notes: ''
  })
  const [toast, setToast] = useState<string | null>(null)

  useEffect(() => {
    if (id) {
      loadDocument()
    }
  }, [id])

  const loadDocument = async () => {
    if (!id) return
    try {
      const doc = await get_document(id)
      setDocument(doc)
      setForm({
        validation_status: 'valid',
        notes: doc.validation_notes || ''
      })
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!id) return
    setSubmitting(true)
    try {
      await validate_document(id, form)
      setToast('Document validation updated successfully')
      setTimeout(() => navigate('/documents'), 1000)
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return <div>Loading...</div>
  }

  if (!document) {
    return <div>Document not found</div>
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Validate Document</h1>
        <p className="page-description">Review and validate uploaded document</p>
      </div>

      <div className="card">
        <div style={{ padding: '1.5rem' }}>
          <div style={{ marginBottom: '2rem' }}>
            <h3>Document Details</h3>
            <p><strong>Filename:</strong> {document.filename}</p>
            <p><strong>Type:</strong> {document.document_type.replace('_', ' ')}</p>
            <p><strong>Current Status:</strong> 
              <span className={`status-pill status-${document.validation_status}`} style={{ marginLeft: '0.5rem' }}>
                {document.validation_status.replace('_', ' ')}
              </span>
            </p>
            {document.confidence_score && (
              <p><strong>Confidence Score:</strong> {Math.round(document.confidence_score * 100)}%</p>
            )}
          </div>

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">Validation Status <span className="form-required">*</span></label>
              <select
                className="form-select"
                value={form.validation_status}
                onChange={(e) => setForm(prev => ({ ...prev, validation_status: e.target.value as 'valid' | 'invalid' }))}
              >
                <option value="valid">Valid</option>
                <option value="invalid">Invalid</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Notes</label>
              <textarea
                className="form-textarea"
                value={form.notes}
                onChange={(e) => setForm(prev => ({ ...prev, notes: e.target.value }))}
                placeholder="Add validation notes..."
              />
            </div>
            <div className="actions">
              <button type="button" onClick={() => navigate('/documents')} className="btn btn-secondary">
                Back
              </button>
              <button type="submit" disabled={submitting} className="btn btn-primary">
                {submitting ? 'Updating...' : 'Update Validation'}
              </button>
            </div>
          </form>
        </div>
      </div>

      {toast && (
        <div className={`toast ${toast.includes('success') ? 'toast-success' : 'toast-error'}`}>
          {toast}
          <button onClick={() => setToast(null)} style={{ marginLeft: '1rem', background: 'none', border: 'none' }}>×</button>
        </div>
      )}
    </div>
  )
}