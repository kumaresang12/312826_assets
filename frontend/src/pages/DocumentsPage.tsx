import React, { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { get_documents, upload_document, delete_document } from '../api-client'
import type { DocumentResponse, DocumentRequest, DocumentListParams } from '../types'
import { DOCUMENT_TYPE_OPTIONS, DOCUMENT_STATUS_OPTIONS } from '../types'

export default function DocumentsPage() {
  const [documents, setDocuments] = useState<DocumentResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [showUploadModal, setShowUploadModal] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [formData, setFormData] = useState<Omit<DocumentRequest, 'file_content'> & { file?: File }>({
    application_id: '',
    document_type: 'identity',
    file_name: '',
    file_size: 0,
    mime_type: 'application/pdf'
  })
  const [filters, setFilters] = useState<DocumentListParams>({})

  const loadDocuments = async (params: DocumentListParams = {}) => {
    try {
      setLoading(true)
      const response = await get_documents(params)
      setDocuments(response.data)
      setError(null)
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

  const handleFilterChange = (field: keyof DocumentListParams, value: string) => {
    setFilters(prev => ({
      ...prev,
      [field]: value === '' ? undefined : value
    }))
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      setFormData(prev => ({
        ...prev,
        file,
        file_name: file.name,
        file_size: file.size,
        mime_type: file.type as any
      }))
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.file) return

    try {
      setUploading(true)
      const reader = new FileReader()
      reader.onload = async () => {
        const base64 = reader.result as string
        const file_content = base64.split(',')[1]
        
        await upload_document({
          application_id: formData.application_id,
          document_type: formData.document_type,
          file_name: formData.file_name,
          file_content,
          file_size: formData.file_size,
          mime_type: formData.mime_type
        })
        
        setToast('Document uploaded successfully')
        setShowUploadModal(false)
        loadDocuments(filters)
      }
      reader.readAsDataURL(formData.file)
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setUploading(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this document?')) return

    try {
      await delete_document(id)
      setToast('Document deleted successfully')
      loadDocuments(filters)
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const formatFileSize = (bytes: number) => {
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    if (bytes === 0) return '0 Bytes'
    const i = Math.floor(Math.log(bytes) / Math.log(1024))
    return Math.round(bytes / Math.pow(1024, i) * 100) / 100 + ' ' + sizes[i]
  }

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-IN')
  }

  const getStatusBadge = (status: string) => {
    const statusClasses: Record<string, string> = {
      uploaded: 'status-uploaded',
      processing: 'status-processing',
      verified: 'status-verified',
      rejected: 'status-rejected'
    }
    return (
      <span className={`status-badge ${statusClasses[status] || 'status-uploaded'}`}>
        {status}
      </span>
    )
  }

  const columns: Column<DocumentResponse>[] = [
    {
      key: 'file_name',
      header: 'File Name',
      render: (value, row) => (
        <div>
          <strong>{value}</strong>
          {row.s3_url && (
            <a
              href={row.s3_url}
              target="_blank"
              rel="noopener noreferrer"
              style={{ marginLeft: '8px', color: 'var(--primary-blue)' }}
            >
              View
            </a>
          )}
        </div>
      )
    },
    {
      key: 'document_type',
      header: 'Type',
      render: (value) => String(value).replace('_', ' ').toUpperCase()
    },
    {
      key: 'file_size',
      header: 'Size',
      render: (value) => formatFileSize(Number(value))
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => getStatusBadge(String(value))
    },
    {
      key: 'created_at',
      header: 'Uploaded',
      render: (value) => formatDate(String(value))
    },
    {
      key: 'id',
      header: 'Actions',
      render: (value) => (
        <div className="actions-cell">
          <button
            className="btn btn-danger btn-sm"
            onClick={() => handleDelete(String(value))}
          >
            Delete
          </button>
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Documents</h1>
        <button
          className="btn btn-primary"
          onClick={() => {
            setFormData({
              application_id: '',
              document_type: 'identity',
              file_name: '',
              file_size: 0,
              mime_type: 'application/pdf'
            })
            setShowUploadModal(true)
          }}
        >
          + Upload Document
        </button>
      </div>

      <div className="filters-card">
        <div className="filters-grid">
          <div className="form-group">
            <label className="form-label">Document Type</label>
            <select
              className="form-select"
              value={filters.document_type || ''}
              onChange={(e) => handleFilterChange('document_type', e.target.value)}
            >
              <option value="">All Types</option>
              {DOCUMENT_TYPE_OPTIONS.map(type => (
                <option key={type} value={type}>
                  {type.replace('_', ' ').toUpperCase()}
                </option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Status</label>
            <select
              className="form-select"
              value={filters.status || ''}
              onChange={(e) => handleFilterChange('status', e.target.value)}
            >
              <option value="">All Statuses</option>
              {DOCUMENT_STATUS_OPTIONS.map(status => (
                <option key={status} value={status}>
                  {status.replace('_', ' ')}
                </option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <button
              className="btn btn-secondary"
              onClick={() => loadDocuments(filters)}
            >
              {loading ? <span className="loading-spinner"></span> : 'Refresh'}
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="toast" style={{ background: 'var(--red-500)' }}>
          {error}
        </div>
      )}

      <DataTable data={documents} columns={columns} />

      {showUploadModal && (
        <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && setShowUploadModal(false)}>
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Upload Document</h2>
              <button className="modal-close" onClick={() => setShowUploadModal(false)}>×</button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Application ID *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.application_id}
                    onChange={(e) => setFormData(prev => ({ ...prev, application_id: e.target.value }))}
                    placeholder="Enter application UUID"
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Document Type *</label>
                  <select
                    className="form-select"
                    value={formData.document_type}
                    onChange={(e) => setFormData(prev => ({ ...prev, document_type: e.target.value as any }))}
                    required
                  >
                    {DOCUMENT_TYPE_OPTIONS.map(type => (
                      <option key={type} value={type}>
                        {type.replace('_', ' ').toUpperCase()}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">File *</label>
                  <input
                    type="file"
                    className="form-input"
                    onChange={handleFileChange}
                    accept=".pdf,.jpg,.jpeg,.png,.doc,.docx,.xlsx"
                    required
                  />
                </div>
              </div>

              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowUploadModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={uploading}>
                  {uploading ? <span className="loading-spinner"></span> : 'Upload Document'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  )
}