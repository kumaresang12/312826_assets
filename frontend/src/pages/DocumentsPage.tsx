import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_application, get_application_documents, upload_application_document } from '../api-client'
import type { ApplicationResponse, DocumentResponse, DocumentRequest } from '../types'
import { DOCUMENT_TYPE_OPTIONS } from '../types'

export default function DocumentsPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [application, setApplication] = useState<ApplicationResponse | null>(null)
  const [documents, setDocuments] = useState<DocumentResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState<string | null>(null)
  const [showUploadModal, setShowUploadModal] = useState(false)
  
  const [uploadForm, setUploadForm] = useState<DocumentRequest>({
    document_type: 'drivers_license',
    file_name: '',
    file_url: ''
  })

  useEffect(() => {
    const loadData = async () => {
      if (!id) return
      
      try {
        setLoading(true)
        const [app, docs] = await Promise.all([
          get_application(id),
          get_application_documents(id)
        ])
        setApplication(app)
        setDocuments(docs)
      } catch (error) {
        setToast((error as Error).message)
      } finally {
        setLoading(false)
      }
    }

    loadData()
  }, [id])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 5000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!application) return
    
    try {
      const newDocument = await upload_application_document(application.id, uploadForm)
      setDocuments(prev => [...prev, newDocument])
      setShowUploadModal(false)
      setUploadForm({
        document_type: 'drivers_license',
        file_name: '',
        file_url: ''
      })
      setToast('Document uploaded successfully')
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('en-US')
  }

  if (loading) {
    return <div className="loading">Loading documents...</div>
  }

  if (!application) {
    return <div className="empty-state">Application not found</div>
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Documents</h1>
        <p className="page-subtitle">{application.application_number} - {application.borrower_name}</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Application Documents</h2>
          <button className="btn btn-primary" onClick={() => setShowUploadModal(true)}>
            Upload Document
          </button>
        </div>
        
        {documents.length === 0 ? (
          <div className="empty-state">
            <p>No documents uploaded</p>
            <button className="btn btn-primary" onClick={() => setShowUploadModal(true)}>
              Upload First Document
            </button>
          </div>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Type</th>
                <th>File Name</th>
                <th>Size</th>
                <th>Status</th>
                <th>Uploaded</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {documents.map(doc => (
                <tr key={doc.id}>
                  <td>{doc.document_type.replace('_', ' ')}</td>
                  <td>{doc.file_name}</td>
                  <td>{doc.file_size ? `${(doc.file_size / 1024).toFixed(1)} KB` : '-'}</td>
                  <td>
                    <span className={`status-pill status-${doc.status}`}>
                      {doc.status}
                    </span>
                  </td>
                  <td>{formatDate(doc.created_at)}</td>
                  <td>
                    <a 
                      href={doc.file_url} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="btn btn-secondary"
                    >
                      Download
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div style={{ marginTop: '24px' }}>
        <button className="btn btn-secondary" onClick={() => navigate('/applications')}>
          Back to Applications
        </button>
      </div>

      {showUploadModal && (
        <div className="modal-backdrop">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Upload Document</h3>
              <button className="modal-close" onClick={() => setShowUploadModal(false)}>×</button>
            </div>
            <form onSubmit={handleUploadSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Document Type *</label>
                  <select 
                    className="form-select"
                    value={uploadForm.document_type}
                    onChange={(e) => setUploadForm(prev => ({ ...prev, document_type: e.target.value as any }))}
                    required
                  >
                    {DOCUMENT_TYPE_OPTIONS.map(type => (
                      <option key={type} value={type}>
                        {type.replace('_', ' ')}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">File Name *</label>
                  <input 
                    type="text"
                    className="form-input"
                    value={uploadForm.file_name}
                    onChange={(e) => setUploadForm(prev => ({ ...prev, file_name: e.target.value }))}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">File URL *</label>
                  <input 
                    type="url"
                    className="form-input"
                    value={uploadForm.file_url}
                    onChange={(e) => setUploadForm(prev => ({ ...prev, file_url: e.target.value }))}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">File Size (bytes)</label>
                  <input 
                    type="number"
                    className="form-input"
                    value={uploadForm.file_size || ''}
                    onChange={(e) => setUploadForm(prev => ({ ...prev, file_size: e.target.value ? Number(e.target.value) : undefined }))}
                    min="1"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Content Type</label>
                  <input 
                    type="text"
                    className="form-input"
                    value={uploadForm.content_type || ''}
                    onChange={(e) => setUploadForm(prev => ({ ...prev, content_type: e.target.value }))}
                    placeholder="e.g. application/pdf"
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowUploadModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Upload
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('successfully') ? 'toast-success' : 'toast-error'}`}>
          {toast}
        </div>
      )}
    </div>
  )
}