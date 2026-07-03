import { useState, useEffect } from 'react'
import { get_documents, upload_documents, update_document, delete_document } from '../api-client'
import type { DocumentResponse, DocumentUpdateRequest, DocumentListParams } from '../types'
import { DOCUMENT_TYPE_OPTIONS, DOCUMENT_STATUS_OPTIONS } from '../types'
import DataTable, { Column } from '../components/DataTable'

export default function DocumentsPage() {
  const [documents, setDocuments] = useState<DocumentResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [showUploadModal, setShowUploadModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editingDocument, setEditingDocument] = useState<DocumentResponse | null>(null)
  const [uploading, setUploading] = useState(false)
  const [deleting, setDeleting] = useState<string | null>(null)
  const [filters, setFilters] = useState<DocumentListParams>({
    page: 1,
    page_size: 20,
    sort_by: 'uploaded_at',
    order: 'desc'
  })
  const [total, setTotal] = useState(0)
  const [uploadFiles, setUploadFiles] = useState<File[]>([])
  const [uploadTypes, setUploadTypes] = useState<string[]>([])
  const [editForm, setEditForm] = useState<DocumentUpdateRequest>({
    type: 'other',
    description: ''
  })

  const loadDocuments = async (params: DocumentListParams = {}) => {
    try {
      setLoading(true)
      setError(null)
      const response = await get_documents({ ...filters, ...params })
      setDocuments(response.documents)
      setTotal(response.total)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadDocuments(filters)
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleFilterChange = (key: keyof DocumentListParams, value: any) => {
    setFilters(prev => ({ ...prev, [key]: value, page: 1 }))
  }

  const handleFileUpload = async (e: React.FormEvent) => {
    e.preventDefault()
    if (uploadFiles.length === 0) return

    // For demo purposes, using a placeholder student ID
    const studentId = 'demo-student-id'

    try {
      setUploading(true)
      const types = uploadTypes.length > 0 ? uploadTypes : new Array(uploadFiles.length).fill('other')
      await upload_documents(studentId, uploadFiles, types)
      setToast('Documents uploaded successfully')
      setShowUploadModal(false)
      setUploadFiles([])
      setUploadTypes([])
      loadDocuments()
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setUploading(false)
    }
  }

  const handleEditDocument = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingDocument) return

    try {
      const updated = await update_document(editingDocument.id, editForm)
      setDocuments(prev => prev.map(doc => doc.id === updated.id ? updated : doc))
      setToast('Document updated successfully')
      setShowEditModal(false)
      setEditingDocument(null)
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleDeleteDocument = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this document?')) return

    try {
      setDeleting(id)
      await delete_document(id)
      setDocuments(prev => prev.filter(doc => doc.id !== id))
      setToast('Document deleted successfully')
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setDeleting(null)
    }
  }

  const openEditModal = (document: DocumentResponse) => {
    setEditingDocument(document)
    setEditForm({
      type: document.type,
      description: document.description || ''
    })
    setShowEditModal(true)
  }

  const formatFileSize = (bytes: number) => {
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    if (bytes === 0) return '0 Bytes'
    const i = Math.floor(Math.log(bytes) / Math.log(1024))
    return Math.round(bytes / Math.pow(1024, i) * 100) / 100 + ' ' + sizes[i]
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString()
  }

  const columns: Column<DocumentResponse>[] = [
    { key: 'filename', header: 'Filename' },
    { 
      key: 'type', 
      header: 'Type',
      render: (type) => (
        <span className={`type-badge type-${type}`}>
          {String(type)}
        </span>
      )
    },
    { 
      key: 'status', 
      header: 'Status',
      render: (status) => (
        <span className={`status-badge status-${status}`}>
          {String(status)}
        </span>
      )
    },
    { 
      key: 'file_size', 
      header: 'Size',
      render: (size) => formatFileSize(Number(size))
    },
    { 
      key: 'uploaded_at', 
      header: 'Uploaded',
      render: (date) => formatDate(String(date))
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => openEditModal(row)}
          >
            Edit
          </button>
          <button
            className="btn btn-danger btn-sm"
            onClick={() => handleDeleteDocument(row.id)}
            disabled={deleting === row.id}
          >
            {deleting === row.id ? 'Deleting...' : 'Delete'}
          </button>
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Documents</h1>
        <p className="page-subtitle">Upload and manage student documents</p>
      </div>

      <div className="filters">
        <div className="form-group">
          <label className="form-label">Type</label>
          <select
            className="form-select"
            value={filters.type || ''}
            onChange={(e) => handleFilterChange('type', e.target.value || undefined)}
          >
            <option value="">All types</option>
            {DOCUMENT_TYPE_OPTIONS.map(type => (
              <option key={type} value={type}>{type}</option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label className="form-label">Status</label>
          <select
            className="form-select"
            value={filters.status || ''}
            onChange={(e) => handleFilterChange('status', e.target.value || undefined)}
          >
            <option value="">All statuses</option>
            {DOCUMENT_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label className="form-label">Sort By</label>
          <select
            className="form-select"
            value={filters.sort_by || 'uploaded_at'}
            onChange={(e) => handleFilterChange('sort_by', e.target.value)}
          >
            <option value="name">Name</option>
            <option value="type">Type</option>
            <option value="uploaded_at">Upload Date</option>
          </select>
        </div>

        <div className="form-group">
          <label className="form-label">Order</label>
          <select
            className="form-select"
            value={filters.order || 'desc'}
            onChange={(e) => handleFilterChange('order', e.target.value)}
          >
            <option value="asc">Ascending</option>
            <option value="desc">Descending</option>
          </select>
        </div>

        <div className="form-group">
          <label className="form-label">&nbsp;</label>
          <button
            className="btn btn-primary"
            onClick={() => setShowUploadModal(true)}
          >
            + Upload Documents
          </button>
        </div>
      </div>

      {error && (
        <div className="error">
          {error}
        </div>
      )}

      {loading ? (
        <div className="loading">Loading documents...</div>
      ) : (
        <>
          <DataTable data={documents} columns={columns} />
          
          <div className="pagination">
            <div className="pagination-info">
              Showing {documents.length} of {total} documents
            </div>
            <div className="pagination-controls">
              <button
                className="btn btn-secondary btn-sm"
                disabled={filters.page === 1}
                onClick={() => handleFilterChange('page', (filters.page || 1) - 1)}
              >
                Previous
              </button>
              <span>Page {filters.page || 1}</span>
              <button
                className="btn btn-secondary btn-sm"
                disabled={documents.length < (filters.page_size || 20)}
                onClick={() => handleFilterChange('page', (filters.page || 1) + 1)}
              >
                Next
              </button>
            </div>
          </div>
        </>
      )}

      {showUploadModal && (
        <div className="modal-overlay" onClick={() => setShowUploadModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Upload Documents</h2>
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => setShowUploadModal(false)}
              >
                ×
              </button>
            </div>
            <form onSubmit={handleFileUpload}>
              <div className="modal-content">
                <div className="form-group">
                  <label className="form-label">Files (up to 20) *</label>
                  <input
                    type="file"
                    multiple
                    className="form-input"
                    onChange={(e) => {
                      const files = Array.from(e.target.files || [])
                      setUploadFiles(files.slice(0, 20))
                      setUploadTypes(new Array(Math.min(files.length, 20)).fill('other'))
                    }}
                  />
                </div>

                {uploadFiles.length > 0 && (
                  <div className="form-group">
                    <label className="form-label">Document Types</label>
                    {uploadFiles.map((file, index) => (
                      <div key={index} style={{ display: 'flex', gap: 'var(--spacing-md)', alignItems: 'center', marginBottom: 'var(--spacing-sm)' }}>
                        <span style={{ flex: 1, fontSize: '14px' }}>{file.name}</span>
                        <select
                          className="form-select"
                          value={uploadTypes[index] || 'other'}
                          onChange={(e) => {
                            const newTypes = [...uploadTypes]
                            newTypes[index] = e.target.value
                            setUploadTypes(newTypes)
                          }}
                        >
                          {DOCUMENT_TYPE_OPTIONS.map(type => (
                            <option key={type} value={type}>{type}</option>
                          ))}
                        </select>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowUploadModal(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={uploadFiles.length === 0 || uploading}
                >
                  {uploading ? 'Uploading...' : 'Upload Documents'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && editingDocument && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Document</h2>
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => setShowEditModal(false)}
              >
                ×
              </button>
            </div>
            <form onSubmit={handleEditDocument}>
              <div className="modal-content">
                <div className="form-group">
                  <label className="form-label">Type</label>
                  <select
                    className="form-select"
                    value={editForm.type || 'other'}
                    onChange={(e) => setEditForm(prev => ({ ...prev, type: e.target.value as any }))}
                  >
                    {DOCUMENT_TYPE_OPTIONS.map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-textarea"
                    value={editForm.description || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, description: e.target.value }))}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowEditModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update Document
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