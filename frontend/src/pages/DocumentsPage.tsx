import React, { useState, useEffect } from 'react'
import { get_student_documents, upload_document, delete_document } from '../api-client'
import DataTable from '../components/DataTable'
import type { DocumentResponse } from '../types'
import { DOCUMENT_TYPE_OPTIONS, VERIFICATION_STATUS_OPTIONS } from '../types'

export default function DocumentsPage() {
  const [documents, setDocuments] = useState<DocumentResponse[]>([])
  const [loading, setLoading] = useState(false)
  const [showModal, setShowModal] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [filters, setFilters] = useState({
    document_type: [] as string[],
    verification_status: ''
  })
  const [form, setForm] = useState({
    file: null as File | null,
    document_type: 'transcript'
  })
  const [toast, setToast] = useState<string | null>(null)

  const loadDocuments = async () => {
    setLoading(true)
    try {
      const data = await get_student_documents()
      setDocuments(data)
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadDocuments()
  }, [])

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.file) return
    
    setUploading(true)
    try {
      await upload_document(form.file, form.document_type)
      setToast('Document uploaded successfully')
      setShowModal(false)
      setForm({ file: null, document_type: 'transcript' })
      loadDocuments()
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setUploading(false)
    }
  }

  const handleDelete = async (id: string, filename: string) => {
    if (!window.confirm(`Are you sure you want to delete ${filename}?`)) return
    
    try {
      await delete_document(id)
      setToast('Document deleted successfully')
      loadDocuments()
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return bytes + ' B'
    if (bytes < 1024 * 1024) return Math.round(bytes / 1024) + ' KB'
    return Math.round(bytes / (1024 * 1024)) + ' MB'
  }

  const filteredDocuments = documents.filter(doc => {
    if (filters.document_type.length > 0 && !filters.document_type.includes(doc.document_type)) {
      return false
    }
    if (filters.verification_status && doc.verification_status !== filters.verification_status) {
      return false
    }
    return true
  })

  const handleTypeFilterChange = (type: string, checked: boolean) => {
    if (checked) {
      setFilters({ ...filters, document_type: [...filters.document_type, type] })
    } else {
      setFilters({ ...filters, document_type: filters.document_type.filter(t => t !== type) })
    }
  }

  const columns = [
    {
      key: 'document_type' as keyof DocumentResponse,
      header: 'Type',
      render: (value: any) => (
        <span style={{ 
          padding: '0.25rem 0.5rem', 
          background: 'var(--secondary)', 
          borderRadius: '4px',
          fontSize: '0.75rem'
        }}>
          {String(value).replace('_', ' ').toUpperCase()}
        </span>
      )
    },
    {
      key: 'filename' as keyof DocumentResponse,
      header: 'Filename'
    },
    {
      key: 'file_size' as keyof DocumentResponse,
      header: 'Size',
      render: (value: any) => formatFileSize(value)
    },
    {
      key: 'verification_status' as keyof DocumentResponse,
      header: 'Status',
      render: (value: any) => (
        <span className={`status-pill status-${value}`}>
          {String(value).toUpperCase()}
        </span>
      )
    },
    {
      key: 'created_at' as keyof DocumentResponse,
      header: 'Uploaded',
      render: (value: any) => new Date(value).toLocaleDateString()
    },
    {
      key: 'id' as keyof DocumentResponse,
      header: 'Actions',
      render: (value: any, row: DocumentResponse) => (
        <button 
          className="btn btn-small btn-danger" 
          onClick={() => handleDelete(row.id, row.filename)}
        >
          Delete
        </button>
      )
    }
  ]

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">My Documents</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>
          + Upload Document
        </button>
      </div>
      
      {toast && <div className={`toast ${toast.includes('successfully') ? '' : 'error'}`}>{toast}</div>}
      
      <div className="filters-section">
        <h3>Filters</h3>
        <div className="filters-grid">
          <div className="form-group">
            <label className="form-label">Document Type</label>
            {DOCUMENT_TYPE_OPTIONS.map(type => (
              <label key={type} style={{ display: 'block', marginBottom: '0.25rem' }}>
                <input
                  type="checkbox"
                  checked={filters.document_type.includes(type)}
                  onChange={(e) => handleTypeFilterChange(type, e.target.checked)}
                  style={{ marginRight: '0.5rem' }}
                />
                {type.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
              </label>
            ))}
          </div>
          
          <div className="form-group">
            <label className="form-label">Verification Status</label>
            <select
              className="form-select"
              value={filters.verification_status}
              onChange={(e) => setFilters({ ...filters, verification_status: e.target.value })}
            >
              <option value="">All Statuses</option>
              {VERIFICATION_STATUS_OPTIONS.map(status => (
                <option key={status} value={status}>
                  {status.toUpperCase()}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>
      
      {loading ? (
        <div className="loading">Loading documents...</div>
      ) : (
        <DataTable
          data={filteredDocuments}
          columns={columns}
          emptyMessage="No documents found. Upload your first document to get started."
        />
      )}
      
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Upload Document</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            
            <form onSubmit={handleUpload}>
              <div className="form-group">
                <label className="form-label">Document Type *</label>
                <select
                  className="form-select"
                  value={form.document_type}
                  onChange={(e) => setForm({ ...form, document_type: e.target.value })}
                  required
                >
                  {DOCUMENT_TYPE_OPTIONS.map(type => (
                    <option key={type} value={type}>
                      {type.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                    </option>
                  ))}
                </select>
              </div>
              
              <div className="form-group">
                <label className="form-label">File *</label>
                <input
                  type="file"
                  className="form-input"
                  accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                  onChange={(e) => setForm({ ...form, file: e.target.files?.[0] || null })}
                  required
                />
                <small style={{ color: 'var(--text-secondary)' }}>
                  Accepted formats: PDF, DOC, DOCX, JPG, PNG (max 10MB)
                </small>
              </div>
              
              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={uploading || !form.file}>
                  {uploading ? 'Uploading...' : 'Upload'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}