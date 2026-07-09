import { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { get_documents, create_document, update_document, delete_document, get_customers } from '../api-client'
import type { DocumentResponse, DocumentListParams, DocumentCreateRequest, DocumentUpdateRequest, DocumentStatus, CustomerResponse } from '../types'
import { DOCUMENT_STATUS_OPTIONS, DOCUMENT_TYPE_OPTIONS } from '../types'

export default function DocumentsPage() {
  const [documents, setDocuments] = useState<DocumentResponse[]>([])
  const [customers, setCustomers] = useState<CustomerResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [filters, setFilters] = useState<DocumentListParams>({})
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [createForm, setCreateForm] = useState<Omit<DocumentCreateRequest, 'file'> & { file: File | null }>({
    customer_id: '',
    document_type: 'national_id',
    file: null
  })
  const [submitting, setSubmitting] = useState(false)
  const [updatingStatus, setUpdatingStatus] = useState<string | null>(null)

  useEffect(() => {
    loadDocuments()
    loadCustomers()
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const loadDocuments = async () => {
    try {
      setLoading(true)
      setError(null)
      const response = await get_documents(filters)
      setDocuments(response.documents)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadCustomers = async () => {
    try {
      const response = await get_customers()
      setCustomers(response.customers)
    } catch (err) {
      console.error('Failed to load customers:', err)
    }
  }

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!createForm.file) return
    setSubmitting(true)
    try {
      const document = await create_document({
        customer_id: createForm.customer_id,
        document_type: createForm.document_type,
        file: createForm.file
      })
      setDocuments([...documents, document])
      setShowCreateModal(false)
      setCreateForm({
        customer_id: '',
        document_type: 'national_id',
        file: null
      })
      setToast('Document uploaded successfully')
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleStatusUpdate = async (documentId: string, status: DocumentStatus) => {
    setUpdatingStatus(documentId)
    try {
      const data: DocumentUpdateRequest = { status }
      const updated = await update_document(documentId, data)
      setDocuments(documents.map(d => d.id === updated.id ? updated : d))
      setToast('Document status updated')
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setUpdatingStatus(null)
    }
  }

  const handleDelete = async (documentId: string) => {
    if (!window.confirm('Are you sure you want to delete this document?')) return
    try {
      await delete_document(documentId)
      setDocuments(documents.filter(d => d.id !== documentId))
      setToast('Document deleted successfully')
    } catch (err) {
      setError((err as Error).message)
    }
  }

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString()
  }

  const columns: Column<DocumentResponse>[] = [
    { key: 'customer_id', header: 'Customer ID' },
    { key: 'document_type', header: 'Document Type' },
    { key: 'file_name', header: 'File Name' },
    { 
      key: 'status', 
      header: 'Status',
      render: (_, row) => (
        <select
          className="form-select"
          value={row.status}
          onChange={(e) => handleStatusUpdate(row.id, e.target.value as DocumentStatus)}
          disabled={updatingStatus === row.id}
        >
          {DOCUMENT_STATUS_OPTIONS.map(status => (
            <option key={status} value={status}>{status}</option>
          ))}
        </select>
      )
    },
    { 
      key: 'file_size', 
      header: 'File Size',
      render: (value) => formatFileSize(Number(value))
    },
    { 
      key: 'created_at', 
      header: 'Created',
      render: (value) => formatDate(String(value))
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <button 
          className="btn btn-sm btn-danger"
          onClick={() => handleDelete(row.id)}
        >
          Delete
        </button>
      )
    }
  ]

  if (loading) {
    return <div className="loading">Loading documents...</div>
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Documents</h1>
        <button 
          className="btn btn-primary"
          onClick={() => setShowCreateModal(true)}
        >
          + Upload Document
        </button>
      </div>

      {error && (
        <div className="error-message">
          {error}
          <button onClick={() => setError(null)} style={{ float: 'right' }}>×</button>
        </div>
      )}

      <div className="filters">
        <div className="filter-grid">
          <div className="form-group">
            <label className="form-label">Customer ID</label>
            <input
              type="text"
              className="form-input"
              placeholder="Enter customer ID..."
              value={filters.customer_id || ''}
              onChange={(e) => setFilters({ ...filters, customer_id: e.target.value || undefined })}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Status</label>
            <select 
              className="form-select"
              value={filters.status || ''}
              onChange={(e) => setFilters({ ...filters, status: e.target.value as DocumentStatus || undefined })}
            >
              <option value="">All</option>
              {DOCUMENT_STATUS_OPTIONS.map(status => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">&nbsp;</label>
            <button 
              className="btn btn-secondary"
              onClick={loadDocuments}
            >
              Refresh
            </button>
          </div>
        </div>
      </div>

      <DataTable data={documents} columns={columns} />

      {showCreateModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Upload Document</h2>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="form-group">
                <label className="form-label">Customer *</label>
                <select
                  className="form-select"
                  required
                  value={createForm.customer_id}
                  onChange={(e) => setCreateForm({ ...createForm, customer_id: e.target.value })}
                >
                  <option value="">Select customer...</option>
                  {customers.map(customer => (
                    <option key={customer.id} value={customer.id}>
                      {customer.name} ({customer.customer_id})
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Document Type *</label>
                <select
                  className="form-select"
                  required
                  value={createForm.document_type}
                  onChange={(e) => setCreateForm({ ...createForm, document_type: e.target.value as any })}
                >
                  {DOCUMENT_TYPE_OPTIONS.map(type => (
                    <option key={type} value={type}>{type.replace('_', ' ')}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">File *</label>
                <div className="file-upload">
                  <input
                    type="file"
                    required
                    accept="image/*,.pdf"
                    onChange={(e) => setCreateForm({ ...createForm, file: e.target.files?.[0] || null })}
                  />
                  <div>
                    {createForm.file ? createForm.file.name : 'Choose file...'}
                  </div>
                </div>
              </div>
              <div className="modal-actions">
                <button 
                  type="button" 
                  className="btn btn-secondary"
                  onClick={() => setShowCreateModal(false)}
                  disabled={submitting}
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="btn btn-primary"
                  disabled={submitting || !createForm.file}
                >
                  {submitting ? 'Uploading...' : 'Upload Document'}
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