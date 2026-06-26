import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_documents, verify_document } from '../api-client'
import type { DocumentResponse } from '../types'

export default function VerifyPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [document, setDocument] = useState<DocumentResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [verifyForm, setVerifyForm] = useState({ status: '', rejection_reason: '' })
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    const loadDocument = async () => {
      if (!id) return
      try {
        const data = await get_documents({})
        const foundDocument = data.find((doc: DocumentResponse) => doc.id === id)
        if (foundDocument) {
          setDocument(foundDocument)
        } else {
          setError('Document not found')
        }
      } catch (e) {
        setError((e as Error).message)
      } finally {
        setLoading(false)
      }
    }
    loadDocument()
  }, [id])

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!document) return
    
    setSubmitting(true)
    try {
      await verify_document(document.id, {
        status: verifyForm.status as 'approved' | 'rejected',
        rejection_reason: verifyForm.rejection_reason || undefined
      })
      navigate('/documents')
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) return <div className="loading">Loading document...</div>
  if (error) return <div className="error">Error: {error}</div>
  if (!document) return <div className="error">Document not found</div>

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Verify Document</h1>
        <button className="btn btn-secondary" onClick={() => navigate(-1)}>
          ← Back
        </button>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Document Details</h2>
        </div>
        
        <div className="card-body">
          <div style={{ marginBottom: '2rem' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '1rem' }}>
              <div>
                <label style={{ fontWeight: '600', display: 'block', marginBottom: '0.5rem' }}>Type</label>
                <div>{document.document_type.replace('_', ' ')}</div>
              </div>
              <div>
                <label style={{ fontWeight: '600', display: 'block', marginBottom: '0.5rem' }}>File Name</label>
                <div>{document.file_name}</div>
              </div>
              <div>
                <label style={{ fontWeight: '600', display: 'block', marginBottom: '0.5rem' }}>Upload Date</label>
                <div>{new Date(document.upload_date).toLocaleDateString()}</div>
              </div>
              <div>
                <label style={{ fontWeight: '600', display: 'block', marginBottom: '0.5rem' }}>Current Status</label>
                <span className={`pill pill-${document.verification_status}`}>
                  {document.verification_status}
                </span>
              </div>
            </div>
          </div>

          {document.verification_status === 'pending' && (
            <form onSubmit={handleVerify}>
              <div className="form-group">
                <label>Verification Decision *</label>
                <select
                  className="select"
                  required
                  value={verifyForm.status}
                  onChange={(e) => setVerifyForm(prev => ({ ...prev, status: e.target.value }))}
                >
                  <option value="">Select Decision...</option>
                  <option value="approved">Approve</option>
                  <option value="rejected">Reject</option>
                </select>
              </div>
              
              {verifyForm.status === 'rejected' && (
                <div className="form-group">
                  <label>Rejection Reason</label>
                  <textarea
                    className="textarea"
                    placeholder="Explain why this document was rejected..."
                    value={verifyForm.rejection_reason}
                    onChange={(e) => setVerifyForm(prev => ({ ...prev, rejection_reason: e.target.value }))}
                  />
                </div>
              )}
              
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => navigate(-1)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Updating...' : 'Update Status'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}