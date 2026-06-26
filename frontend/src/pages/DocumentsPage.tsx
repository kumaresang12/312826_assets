import { useState, useEffect } from 'react'
import { get_documents, upload_document, verify_document } from '../api-client'
import DataTable from '../components/DataTable'
import type { Column } from '../components/DataTable'
import type { DocumentResponse, DocumentListParams } from '../types'
import { DOCUMENT_TYPE_OPTIONS, VERIFICATION_STATUS_OPTIONS } from '../types'

export default function DocumentsPage() {
  const [documents, setDocuments] = useState<DocumentResponse[]>([])
  const [filters, setFilters] = useState<DocumentListParams>({ student_id: '00000000-0000-0000-0000-000000000000' })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showUploadModal, setShowUploadModal] = useState(false)
  const [showVerifyModal, setShowVerifyModal] = useState(false)
  const [selectedDocument, setSelectedDocument] = useState<DocumentResponse | null>(null)
  const [uploadForm, setUploadForm] = useState({ document_type: '', file: null as File | null })
  const [verifyForm, setVerifyForm] = useState({ status: '', rejection_reason: '' })
  const [toast, setToast] = useState<string | null>(null)

  const loadData = async (params: DocumentListParams) => {
    try {
      setLoading(true)
      const data = await get_documents(params)
      setDocuments(data)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (filters.student_id) {
      loadData(filters)
    }
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!uploadForm.file) return
    
    const formData = new FormData()
    formData.append('student_id', filters.student_id)
    formData.append('document_type', uploadForm.document_type)
    formData.append('file', uploadForm.file)
    
    try {
      const newDoc = await upload_document(formData)
      setDocuments(prev => [newDoc, ...prev])
      setShowUploadModal(false)
      setUploadForm({ document_type: '', file: null })
      setToast('Document uploaded successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedDocument) return
    
    try {
      const updatedDoc = await verify_document(selectedDocument.id, {
        status: verifyForm.status as 'approved' | 'rejected',
        rejection_reason: verifyForm.rejection_reason || undefined
      })
      setDocuments(prev => prev.map(d => d.id === updatedDoc.id ? updatedDoc : d))
      setShowVerifyModal(false)
      setSelectedDocument(null)
      setVerifyForm({ status: '', rejection_reason: '' })
      setToast('Document verification updated')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const openVerifyModal = (document: DocumentResponse) => {
    setSelectedDocument(document)
    setVerifyForm({ status: '', rejection_reason: '' })
    setShowVerifyModal(true)
  }

  const columns: Column<DocumentResponse>[] = [
    {
      key: 'document_type',
      header: 'Type',
      render: (value) => String(value).replace('_', ' ')
    },
    { key: 'file_name', header: 'File Name' },
    {
      key: 'upload_date',
      header: 'Upload Date',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'verification_status',
      header: 'Status',
      render: (value) => <span className={`pill pill-${value}`}>{String(value)}</span>
    },
    { key: 'verified_by', header: 'Verified By' },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        row.verification_status === 'pending' ? (
          <button className="btn btn-sm btn-primary" onClick={() => openVerifyModal(row)}>
            Verify
          </button>
        ) : null
      )
    }
  ]

  if (loading) return <div className="loading">Loading documents...</div>
  if (error) return <div className="error">Error: {error}</div>

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Documents</h1>
        <p className="page-description">Upload and manage verification documents</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Document Management</h2>
          <button className="btn btn-primary" onClick={() => setShowUploadModal(true)}>
            + Upload Document
          </button>
        </div>
        
        <div className="card-body">
          <div className="filters">
            <div className="input-group">
              <label>Student ID</label>
              <input
                type="text"
                className="input"
                value={filters.student_id}
                onChange={(e) => setFilters(prev => ({ ...prev, student_id: e.target.value }))}
              />
            </div>
            
            <div className="input-group">
              <label>Document Type</label>
              <select
                className="select"
                value={filters.document_type?.[0] || ''}
                onChange={(e) => setFilters(prev => ({ 
                  ...prev, 
                  document_type: e.target.value ? [e.target.value as any] : undefined 
                }))}
              >
                <option value="">All Types</option>
                {DOCUMENT_TYPE_OPTIONS.map(type => (
                  <option key={type} value={type}>{type.replace('_', ' ')}</option>
                ))}
              </select>
            </div>
            
            <div className="input-group">
              <label>Status</label>
              <select
                className="select"
                value={filters.status?.[0] || ''}
                onChange={(e) => setFilters(prev => ({ 
                  ...prev, 
                  status: e.target.value ? [e.target.value as any] : undefined 
                }))}
              >
                <option value="">All Status</option>
                {VERIFICATION_STATUS_OPTIONS.map(status => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </select>
            </div>
          </div>
          
          <DataTable data={documents} columns={columns} />
        </div>
      </div>

      {showUploadModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Upload Document</h3>
              <button className="modal-close" onClick={() => setShowUploadModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <form onSubmit={handleUpload}>
                <div className="form-group">
                  <label>Document Type *</label>
                  <select
                    className="select"
                    required
                    value={uploadForm.document_type}
                    onChange={(e) => setUploadForm(prev => ({ ...prev, document_type: e.target.value }))}
                  >
                    <option value="">Select Type...</option>
                    {DOCUMENT_TYPE_OPTIONS.map(type => (
                      <option key={type} value={type}>{type.replace('_', ' ')}</option>
                    ))}
                  </select>
                </div>
                
                <div className="form-group">
                  <label>File *</label>
                  <div className="file-upload">
                    <input
                      type="file"
                      required
                      onChange={(e) => setUploadForm(prev => ({ ...prev, file: e.target.files?.[0] || null }))}
                      accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                    />
                    <p style={{ margin: '0.5rem 0 0', fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                      Accepted formats: PDF, JPG, PNG, DOC, DOCX (max 10MB)
                    </p>
                  </div>
                </div>
                
                <div className="form-actions">
                  <button type="button" className="btn btn-secondary" onClick={() => setShowUploadModal(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary">Upload</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {showVerifyModal && selectedDocument && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Verify Document</h3>
              <button className="modal-close" onClick={() => setShowVerifyModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div style={{ marginBottom: '1rem', padding: '1rem', background: 'var(--bg-secondary)', borderRadius: '6px' }}>
                <strong>{selectedDocument.document_type.replace('_', ' ')}</strong>
                <div style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
                  {selectedDocument.file_name}
                </div>
              </div>
              
              <form onSubmit={handleVerify}>
                <div className="form-group">
                  <label>Verification Status *</label>
                  <select
                    className="select"
                    required
                    value={verifyForm.status}
                    onChange={(e) => setVerifyForm(prev => ({ ...prev, status: e.target.value }))}
                  >
                    <option value="">Select Status...</option>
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
                  <button type="button" className="btn btn-secondary" onClick={() => setShowVerifyModal(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary">Update Status</button>
                </div>
              </form>
            </div>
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