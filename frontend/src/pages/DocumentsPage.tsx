import { useState, useEffect } from 'react'
import { get_documents, upload_document, update_document_status, get_students } from '../api-client'
import type { DocumentResponse, DocumentListParams, UploadDocumentRequest, UpdateDocumentRequest, DocumentType, DocumentStatus, StudentResponse } from '../types'
import { DOCUMENT_TYPE_OPTIONS, DOCUMENT_STATUS_OPTIONS } from '../types'
import DataTable, { Column } from '../components/DataTable'
import { BASE } from '../api-client'

export default function DocumentsPage() {
  const [documents, setDocuments] = useState<DocumentResponse[]>([])
  const [students, setStudents] = useState<StudentResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filters, setFilters] = useState<DocumentListParams>({})
  const [showUploadModal, setShowUploadModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editingDocument, setEditingDocument] = useState<DocumentResponse | null>(null)
  const [uploadForm, setUploadForm] = useState<Omit<UploadDocumentRequest, 'file'> & { file: File | null }>({
    student_id: '',
    document_type: 'transcript',
    file: null,
    description: ''
  })
  const [editForm, setEditForm] = useState<UpdateDocumentRequest | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  const loadData = async (params: DocumentListParams = {}) => {
    try {
      setLoading(true)
      const data = await get_documents(params)
      setDocuments(data.items)
      setError(null)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadStudents = async () => {
    try {
      const data = await get_students({ page_size: 100 })
      setStudents(data.items)
    } catch (err) {
      console.error('Failed to load students:', err)
    }
  }

  useEffect(() => {
    loadData(filters)
  }, [filters])

  useEffect(() => {
    loadStudents()
  }, [])

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!uploadForm.file) return
    try {
      const newDocument = await upload_document({
        student_id: uploadForm.student_id,
        document_type: uploadForm.document_type,
        file: uploadForm.file,
        description: uploadForm.description
      })
      setDocuments(prev => [newDocument, ...prev])
      setShowUploadModal(false)
      setUploadForm({
        student_id: '',
        document_type: 'transcript',
        file: null,
        description: ''
      })
      setToast('Document uploaded successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingDocument || !editForm) return
    try {
      const updatedDocument = await update_document_status(editingDocument.id, editForm)
      setDocuments(prev => prev.map(d => d.id === editingDocument.id ? updatedDocument : d))
      setShowEditModal(false)
      setEditingDocument(null)
      setEditForm(null)
      setToast('Document updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleStatusUpdate = async (id: string, status: DocumentStatus) => {
    try {
      const updatedDocument = await update_document_status(id, { status })
      setDocuments(prev => prev.map(d => d.id === id ? updatedDocument : d))
      setToast('Status updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const openEditModal = (document: DocumentResponse) => {
    setEditingDocument(document)
    setEditForm({
      status: document.status,
      verification_notes: document.verification_notes || '',
      verified_by: document.verified_by || ''
    })
    setShowEditModal(true)
  }

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 B'
    const k = 1024
    const sizes = ['B', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i]
  }

  const columns: Column<DocumentResponse>[] = [
    { key: 'student_name', header: 'Student' },
    {
      key: 'document_type',
      header: 'Type',
      render: (value) => <span className={`status-pill status-pending`}>{value}</span>
    },
    { key: 'filename', header: 'Filename' },
    {
      key: 'file_size',
      header: 'Size',
      render: (value) => formatFileSize(value as number)
    },
    {
      key: 'status',
      header: 'Status',
      render: (value, row) => (
        <select
          className={`status-pill status-${value}`}
          value={value as string}
          onChange={(e) => handleStatusUpdate(row.id, e.target.value as DocumentStatus)}
        >
          {DOCUMENT_STATUS_OPTIONS.map(status => (
            <option key={status} value={status}>{status}</option>
          ))}
        </select>
      )
    },
    { key: 'uploaded_at', header: 'Uploaded', render: (value) => new Date(value as string).toLocaleDateString() },
    { key: 'verified_at', header: 'Verified', render: (value) => value ? new Date(value as string).toLocaleDateString() : 'N/A' },
    {
      key: 'id',
      header: 'Actions',
      render: (value, row) => (
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button onClick={() => openEditModal(row)} className="icon-button">✏️</button>
          <button
            onClick={() => window.open(row.file_url, '_blank')}
            className="button button-secondary"
          >
            Download
          </button>
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Documents</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button onClick={() => loadData(filters)} className="button button-secondary">🔄 Refresh</button>
          <button onClick={() => setShowUploadModal(true)} className="button button-primary">+ Upload Document</button>
        </div>
      </div>

      <div className="filter-bar">
        <div className="form-group">
          <select
            className="form-select"
            value={filters.student_id || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, student_id: e.target.value || undefined }))}
          >
            <option value="">All Students</option>
            {students.map(student => (
              <option key={student.id} value={student.id}>
                {student.first_name} {student.last_name}
              </option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <select
            className="form-select"
            value={filters.document_type || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, document_type: e.target.value as DocumentType || undefined }))}
          >
            <option value="">All Document Types</option>
            {DOCUMENT_TYPE_OPTIONS.map(type => (
              <option key={type} value={type}>{type}</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <select
            className="form-select"
            value={filters.status || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value as DocumentStatus || undefined }))}
          >
            <option value="">All Statuses</option>
            {DOCUMENT_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
      </div>

      {error && (
        <div className="card">
          <div className="card-content">
            <p style={{ color: 'var(--error)' }}>Error: {error}</p>
          </div>
        </div>
      )}

      <DataTable
        data={documents}
        columns={columns}
        loading={loading}
        emptyMessage="No documents found"
      />

      {showUploadModal && (
        <div className="modal-overlay" onClick={() => setShowUploadModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Upload Document</h2>
              <button onClick={() => setShowUploadModal(false)} className="modal-close">×</button>
            </div>
            <form onSubmit={handleUploadSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Student *</label>
                  <select
                    required
                    className="form-select"
                    value={uploadForm.student_id}
                    onChange={(e) => setUploadForm(prev => ({ ...prev, student_id: e.target.value }))}
                  >
                    <option value="">Select a student</option>
                    {students.map(student => (
                      <option key={student.id} value={student.id}>
                        {student.first_name} {student.last_name} ({student.email})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Document Type *</label>
                  <select
                    required
                    className="form-select"
                    value={uploadForm.document_type}
                    onChange={(e) => setUploadForm(prev => ({ ...prev, document_type: e.target.value as DocumentType }))}
                  >
                    {DOCUMENT_TYPE_OPTIONS.map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">File *</label>
                  <div className="file-upload">
                    <input
                      type="file"
                      required
                      className="file-input"
                      onChange={(e) => setUploadForm(prev => ({ ...prev, file: e.target.files?.[0] || null }))}
                    />
                    {uploadForm.file && (
                      <p>Selected: {uploadForm.file.name} ({formatFileSize(uploadForm.file.size)})</p>
                    )}
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-textarea"
                    value={uploadForm.description || ''}
                    onChange={(e) => setUploadForm(prev => ({ ...prev, description: e.target.value }))}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" onClick={() => setShowUploadModal(false)} className="button button-secondary">Cancel</button>
                <button type="submit" className="button button-primary">Upload Document</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && editForm && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Update Document Status</h2>
              <button onClick={() => setShowEditModal(false)} className="modal-close">×</button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-select"
                    value={editForm.status || ''}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, status: e.target.value as DocumentStatus } : null)}
                  >
                    {DOCUMENT_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Verified By</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.verified_by || ''}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, verified_by: e.target.value } : null)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Verification Notes</label>
                  <textarea
                    className="form-textarea"
                    value={editForm.verification_notes || ''}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, verification_notes: e.target.value } : null)}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" onClick={() => setShowEditModal(false)} className="button button-secondary">Cancel</button>
                <button type="submit" className="button button-primary">Update Document</button>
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