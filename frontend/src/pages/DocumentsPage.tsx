import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import DataTable, { Column } from '../components/DataTable'
import { get_documents, create_document, update_document, delete_document, reprocess_document } from '../api-client'
import type { DocumentResponse, DocumentCreateRequest, DocumentUpdateRequest, DocumentListParams } from '../types'
import { DOCUMENT_STATUS_OPTIONS, DOCUMENT_TYPE_OPTIONS, REGULATORY_DOMAIN_OPTIONS } from '../types'

function DocumentsPage() {
  const navigate = useNavigate()
  const [documents, setDocuments] = useState<DocumentResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [filters, setFilters] = useState<DocumentListParams>({})
  const [showUploadModal, setShowUploadModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editingDoc, setEditingDoc] = useState<DocumentResponse | null>(null)
  const [reprocessing, setReprocessing] = useState<string | null>(null)

  const loadDocuments = async (params: DocumentListParams = {}) => {
    try {
      setLoading(true)
      const response = await get_documents(params)
      setDocuments(response.items)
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

  const handleUpload = async (data: DocumentCreateRequest) => {
    try {
      await create_document(data)
      setToast('Document uploaded successfully')
      setShowUploadModal(false)
      loadDocuments(filters)
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleUpdate = async (id: string, data: DocumentUpdateRequest) => {
    try {
      const updated = await update_document(id, data)
      setDocuments(docs => docs.map(d => d.id === id ? updated : d))
      setToast('Document updated successfully')
      setShowEditModal(false)
      setEditingDoc(null)
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this document?')) return
    try {
      await delete_document(id)
      setDocuments(docs => docs.filter(d => d.id !== id))
      setToast('Document deleted successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleReprocess = async (id: string) => {
    setReprocessing(id)
    try {
      const updated = await reprocess_document(id)
      setDocuments(docs => docs.map(d => d.id === id ? updated : d))
      setToast('Document reprocessing started')
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setReprocessing(null)
    }
  }

  const getStatusClass = (status: string) => {
    switch (status) {
      case 'uploaded': return 'status-uploaded'
      case 'processing': return 'status-processing'
      case 'completed': return 'status-completed'
      case 'failed': return 'status-failed'
      default: return 'status-pending'
    }
  }

  const columns: Column<DocumentResponse>[] = [
    { key: 'title', header: 'Title' },
    { key: 'document_type', header: 'Type', render: (value) => String(value).toUpperCase() },
    { key: 'regulatory_domain', header: 'Domain', render: (value) => String(value).replace(/_/g, ' ') },
    { 
      key: 'status', 
      header: 'Status',
      render: (value) => (
        <span className={`status-pill ${getStatusClass(String(value))}`}>
          {String(value)}
        </span>
      )
    },
    { key: 'entities_count', header: 'Entities' },
    { 
      key: 'created_at', 
      header: 'Created',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="table-actions">
          <button className="btn btn-sm" onClick={() => navigate(`/documents/${row.id}`)}>
            View
          </button>
          <button className="btn btn-sm" onClick={() => { setEditingDoc(row); setShowEditModal(true) }}>
            Edit
          </button>
          {row.status === 'failed' && (
            <button 
              className="btn btn-sm btn-warning" 
              onClick={() => handleReprocess(row.id)}
              disabled={reprocessing === row.id}
            >
              {reprocessing === row.id ? 'Reprocessing...' : 'Reprocess'}
            </button>
          )}
          <button className="btn btn-sm btn-error" onClick={() => handleDelete(row.id)}>
            Delete
          </button>
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="card-header">
        <h1 className="card-title">Documents</h1>
        <button className="btn btn-primary" onClick={() => setShowUploadModal(true)}>
          Upload Document
        </button>
      </div>

      {error && <div className="error">{error}</div>}

      <div className="filters">
        <div className="form-group">
          <label className="form-label">Search</label>
          <input 
            className="form-input"
            type="text"
            value={filters.search || ''}
            onChange={(e) => setFilters({...filters, search: e.target.value})}
            placeholder="Search documents..."
          />
        </div>
        <div className="form-group">
          <label className="form-label">Status</label>
          <select 
            className="form-select"
            value={filters.status || ''}
            onChange={(e) => setFilters({...filters, status: e.target.value as any})}
          >
            <option value="">All Statuses</option>
            {DOCUMENT_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Type</label>
          <select 
            className="form-select"
            value={filters.document_type || ''}
            onChange={(e) => setFilters({...filters, document_type: e.target.value as any})}
          >
            <option value="">All Types</option>
            {DOCUMENT_TYPE_OPTIONS.map(type => (
              <option key={type} value={type}>{type.toUpperCase()}</option>
            ))}
          </select>
        </div>
      </div>

      <DataTable 
        data={documents} 
        columns={columns}
        loading={loading}
        emptyMessage="No documents found. Upload your first document to get started."
      />

      {showUploadModal && (
        <UploadModal 
          onSubmit={handleUpload}
          onClose={() => setShowUploadModal(false)}
        />
      )}

      {showEditModal && editingDoc && (
        <EditModal 
          document={editingDoc}
          onSubmit={(data) => handleUpdate(editingDoc.id, data)}
          onClose={() => { setShowEditModal(false); setEditingDoc(null) }}
        />
      )}

      {toast && (
        <div className="toast">
          {toast}
          <button className="modal-close" onClick={() => setToast(null)}>×</button>
        </div>
      )}
    </div>
  )
}

function UploadModal({ onSubmit, onClose }: { onSubmit: (data: DocumentCreateRequest) => void; onClose: () => void }) {
  const [formData, setFormData] = useState<Partial<DocumentCreateRequest>>({
    regulatory_domain: 'data_protection',
    tags: []
  })
  const [file, setFile] = useState<File | null>(null)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!file || !formData.title) return
    onSubmit({
      file,
      title: formData.title,
      description: formData.description,
      regulatory_domain: formData.regulatory_domain!,
      tags: formData.tags
    })
  }

  return (
    <div className="modal">
      <div className="modal-content">
        <div className="modal-header">
          <h3 className="modal-title">Upload Document</h3>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="form-group">
              <label className="form-label">File *</label>
              <input 
                type="file"
                className="form-input"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Title *</label>
              <input 
                className="form-input"
                value={formData.title || ''}
                onChange={(e) => setFormData({...formData, title: e.target.value})}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea 
                className="form-textarea"
                value={formData.description || ''}
                onChange={(e) => setFormData({...formData, description: e.target.value})}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Regulatory Domain *</label>
              <select 
                className="form-select"
                value={formData.regulatory_domain || ''}
                onChange={(e) => setFormData({...formData, regulatory_domain: e.target.value as any})}
                required
              >
                {REGULATORY_DOMAIN_OPTIONS.map(domain => (
                  <option key={domain} value={domain}>{domain.replace(/_/g, ' ')}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary">Upload</button>
          </div>
        </form>
      </div>
    </div>
  )
}

function EditModal({ document, onSubmit, onClose }: { document: DocumentResponse; onSubmit: (data: DocumentUpdateRequest) => void; onClose: () => void }) {
  const [formData, setFormData] = useState<DocumentUpdateRequest>({
    title: document.title,
    description: document.description,
    regulatory_domain: document.regulatory_domain,
    tags: document.tags
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onSubmit(formData)
  }

  return (
    <div className="modal">
      <div className="modal-content">
        <div className="modal-header">
          <h3 className="modal-title">Edit Document</h3>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="form-group">
              <label className="form-label">Title</label>
              <input 
                className="form-input"
                value={formData.title || ''}
                onChange={(e) => setFormData({...formData, title: e.target.value})}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea 
                className="form-textarea"
                value={formData.description || ''}
                onChange={(e) => setFormData({...formData, description: e.target.value})}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Regulatory Domain</label>
              <select 
                className="form-select"
                value={formData.regulatory_domain || ''}
                onChange={(e) => setFormData({...formData, regulatory_domain: e.target.value as any})}
              >
                {REGULATORY_DOMAIN_OPTIONS.map(domain => (
                  <option key={domain} value={domain}>{domain.replace(/_/g, ' ')}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary">Update</button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default DocumentsPage