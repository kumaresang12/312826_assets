import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import DataTable, { Column } from '../components/DataTable'
import { 
  get_documents, 
  get_vendors,
  upload_document, 
  update_document, 
  delete_document, 
  update_document_status,
  download_document
} from '../api-client'
import { 
  DocumentResponse, 
  VendorResponse,
  DocumentListParams,
  DOCUMENT_CATEGORY_OPTIONS,
  DOCUMENT_STATUS_OPTIONS,
  DocumentCategory,
  DocumentStatus
} from '../types'

export default function DocumentsPage() {
  const navigate = useNavigate()
  const [documents, setDocuments] = useState<DocumentResponse[]>([])
  const [vendors, setVendors] = useState<VendorResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [filters, setFilters] = useState<DocumentListParams>({})
  const [showUploadModal, setShowUploadModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editingDocument, setEditingDocument] = useState<DocumentResponse | null>(null)
  const [updating, setUpdating] = useState<string | null>(null)
  const [downloadingId, setDownloadingId] = useState<string | null>(null)
  
  const [uploadForm, setUploadForm] = useState({
    vendor_id: '',
    category: 'tax' as DocumentCategory,
    document_type: '',
    file: null as File | null,
    expiration_date: '',
    issuing_authority: '',
    reference_number: '',
    notes: ''
  })

  const [editForm, setEditForm] = useState({
    document_type: '',
    expiration_date: '',
    issuing_authority: '',
    reference_number: '',
    notes: ''
  })

  const loadDocuments = async (params: DocumentListParams = {}) => {
    try {
      setLoading(true)
      const response = await get_documents(params)
      setDocuments(response.data)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadVendors = async () => {
    try {
      const response = await get_vendors({ page_size: 100 })
      setVendors(response.data)
    } catch (err) {
      console.error('Failed to load vendors:', err)
    }
  }

  useEffect(() => {
    loadDocuments(filters)
  }, [filters])

  useEffect(() => {
    loadVendors()
  }, [])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleUploadDocument = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!uploadForm.file) return

    const formData = new FormData()
    formData.append('vendor_id', uploadForm.vendor_id)
    formData.append('category', uploadForm.category)
    formData.append('document_type', uploadForm.document_type)
    formData.append('file', uploadForm.file)
    if (uploadForm.expiration_date) formData.append('expiration_date', uploadForm.expiration_date)
    if (uploadForm.issuing_authority) formData.append('issuing_authority', uploadForm.issuing_authority)
    if (uploadForm.reference_number) formData.append('reference_number', uploadForm.reference_number)
    if (uploadForm.notes) formData.append('notes', uploadForm.notes)

    try {
      await upload_document(formData)
      setToast('Document uploaded successfully')
      setShowUploadModal(false)
      setUploadForm({
        vendor_id: '',
        category: 'tax',
        document_type: '',
        file: null,
        expiration_date: '',
        issuing_authority: '',
        reference_number: '',
        notes: ''
      })
      loadDocuments(filters)
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleEditDocument = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingDocument) return
    
    try {
      await update_document(editingDocument.id, editForm)
      setToast('Document updated successfully')
      setShowEditModal(false)
      setEditingDocument(null)
      loadDocuments(filters)
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleDeleteDocument = async (id: string, filename: string) => {
    if (!window.confirm(`Delete document "${filename}"?`)) return
    
    try {
      await delete_document(id)
      setToast('Document deleted successfully')
      loadDocuments(filters)
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleStatusUpdate = async (id: string, status: DocumentStatus) => {
    setUpdating(id)
    try {
      await update_document_status(id, status)
      setToast('Status updated successfully')
      loadDocuments(filters)
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setUpdating(null)
    }
  }

  const handleDownload = async (id: string, filename: string) => {
    setDownloadingId(id)
    try {
      const blob = await download_document(id)
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = filename
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      window.URL.revokeObjectURL(url)
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setDownloadingId(null)
    }
  }

  const openEditModal = (document: DocumentResponse) => {
    setEditingDocument(document)
    setEditForm({
      document_type: document.document_type,
      expiration_date: document.expiration_date || '',
      issuing_authority: document.issuing_authority || '',
      reference_number: document.reference_number || '',
      notes: document.notes || ''
    })
    setShowEditModal(true)
  }

  const getVendorName = (vendorId: string) => {
    const vendor = vendors.find(v => v.id === vendorId)
    return vendor?.company_name || 'Unknown'
  }

  const columns: Column<DocumentResponse>[] = [
    {
      key: 'filename',
      header: 'Filename',
      render: (value, row) => (
        <button 
          className="link" 
          onClick={() => handleDownload(row.id, String(value))}
          disabled={downloadingId === row.id}
        >
          {downloadingId === row.id ? 'Downloading...' : String(value)}
        </button>
      )
    },
    {
      key: 'vendor_id',
      header: 'Vendor',
      render: (value) => {
        const vendorName = getVendorName(String(value))
        return (
          <button 
            className="link" 
            onClick={() => navigate(`/vendors/${value}`)}
          >
            {vendorName}
          </button>
        )
      }
    },
    { key: 'category', header: 'Category' },
    { key: 'document_type', header: 'Type' },
    {
      key: 'status',
      header: 'Status',
      render: (value, row) => (
        <select
          value={row.status}
          onChange={(e) => handleStatusUpdate(row.id, e.target.value as DocumentStatus)}
          disabled={updating === row.id}
          className={`status-pill status-${row.status} form-select`}
        >
          {DOCUMENT_STATUS_OPTIONS.map(status => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
        </select>
      )
    },
    {
      key: 'expiration_date',
      header: 'Expires',
      render: (value, row) => {
        if (!value) return 'N/A'
        const date = new Date(String(value))
        const daysUntilExpiry = row.days_until_expiry
        let className = ''
        if (row.is_expired) className = 'text-red'
        else if (daysUntilExpiry !== null && daysUntilExpiry <= 7) className = 'text-orange'
        
        return (
          <span className={className}>
            {date.toLocaleDateString()}
          </span>
        )
      }
    },
    {
      key: 'days_until_expiry',
      header: 'Days Until Expiry',
      render: (value) => value !== null ? `${value} days` : 'N/A'
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button 
            className="icon-btn" 
            onClick={() => handleDownload(row.id, row.filename)}
            disabled={downloadingId === row.id}
            title="Download"
          >
            ⬇
          </button>
          <button className="icon-btn" onClick={() => openEditModal(row)} title="Edit">
            ✎
          </button>
          <button 
            className="icon-btn" 
            onClick={() => handleDeleteDocument(row.id, row.filename)}
            title="Delete"
          >
            ✕
          </button>
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Documents</h1>
        <button className="btn btn-primary" onClick={() => setShowUploadModal(true)}>
          + Upload Document
        </button>
      </div>

      {error && <div className="error">{error}</div>}

      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Filters</h3>
          <button className="btn btn-sm btn-secondary" onClick={() => loadDocuments(filters)}>
            ↻ Refresh
          </button>
        </div>
        <div className="filters">
          <div className="form-group">
            <label className="form-label">Vendor</label>
            <select
              className="form-select"
              value={filters.vendor_id || ''}
              onChange={(e) => setFilters({ ...filters, vendor_id: e.target.value || undefined })}
            >
              <option value="">All Vendors</option>
              {vendors.map(vendor => (
                <option key={vendor.id} value={vendor.id}>
                  {vendor.company_name}
                </option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Categories</label>
            <div className="checkbox-group">
              {DOCUMENT_CATEGORY_OPTIONS.map(category => (
                <label key={category} className="checkbox-item">
                  <input
                    type="checkbox"
                    checked={filters.category?.includes(category) || false}
                    onChange={(e) => {
                      const currentCategories = filters.category || []
                      const newCategories = e.target.checked
                        ? [...currentCategories, category]
                        : currentCategories.filter(c => c !== category)
                      setFilters({ ...filters, category: newCategories.length > 0 ? newCategories : undefined })
                    }}
                  />
                  {category}
                </label>
              ))}
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Status</label>
            <div className="checkbox-group">
              {DOCUMENT_STATUS_OPTIONS.map(status => (
                <label key={status} className="checkbox-item">
                  <input
                    type="checkbox"
                    checked={filters.status?.includes(status) || false}
                    onChange={(e) => {
                      const currentStatuses = filters.status || []
                      const newStatuses = e.target.checked
                        ? [...currentStatuses, status]
                        : currentStatuses.filter(s => s !== status)
                      setFilters({ ...filters, status: newStatuses.length > 0 ? newStatuses : undefined })
                    }}
                  />
                  {status}
                </label>
              ))}
            </div>
          </div>
          <div className="form-group">
            <label className="checkbox-item">
              <input
                type="checkbox"
                checked={filters.expiring_soon || false}
                onChange={(e) => setFilters({ ...filters, expiring_soon: e.target.checked || undefined })}
              />
              Expiring Soon
            </label>
          </div>
        </div>
      </div>

      <div className="card">
        <DataTable
          data={documents}
          columns={columns}
          loading={loading}
          emptyMessage="No documents found."
        />
      </div>

      {showUploadModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Upload Document</h3>
              <button className="modal-close" onClick={() => setShowUploadModal(false)}>×</button>
            </div>
            <form onSubmit={handleUploadDocument}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Vendor *</label>
                    <select
                      className="form-select"
                      required
                      value={uploadForm.vendor_id}
                      onChange={(e) => setUploadForm({ ...uploadForm, vendor_id: e.target.value })}
                    >
                      <option value="">Select Vendor</option>
                      {vendors.map(vendor => (
                        <option key={vendor.id} value={vendor.id}>
                          {vendor.company_name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Category *</label>
                    <select
                      className="form-select"
                      required
                      value={uploadForm.category}
                      onChange={(e) => setUploadForm({ ...uploadForm, category: e.target.value as DocumentCategory })}
                    >
                      {DOCUMENT_CATEGORY_OPTIONS.map(category => (
                        <option key={category} value={category}>
                          {category}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Document Type *</label>
                    <input
                      type="text"
                      className="form-input"
                      required
                      value={uploadForm.document_type}
                      onChange={(e) => setUploadForm({ ...uploadForm, document_type: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Expiration Date</label>
                    <input
                      type="date"
                      className="form-input"
                      value={uploadForm.expiration_date}
                      onChange={(e) => setUploadForm({ ...uploadForm, expiration_date: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Issuing Authority</label>
                    <input
                      type="text"
                      className="form-input"
                      value={uploadForm.issuing_authority}
                      onChange={(e) => setUploadForm({ ...uploadForm, issuing_authority: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Reference Number</label>
                    <input
                      type="text"
                      className="form-input"
                      value={uploadForm.reference_number}
                      onChange={(e) => setUploadForm({ ...uploadForm, reference_number: e.target.value })}
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">File *</label>
                  <input
                    type="file"
                    className="form-input"
                    required
                    onChange={(e) => setUploadForm({ ...uploadForm, file: e.target.files?.[0] || null })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea
                    className="form-textarea"
                    value={uploadForm.notes}
                    onChange={(e) => setUploadForm({ ...uploadForm, notes: e.target.value })}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowUploadModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Upload Document
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && editingDocument && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Edit Document</h3>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleEditDocument}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Document Type</label>
                    <input
                      type="text"
                      className="form-input"
                      value={editForm.document_type}
                      onChange={(e) => setEditForm({ ...editForm, document_type: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Expiration Date</label>
                    <input
                      type="date"
                      className="form-input"
                      value={editForm.expiration_date}
                      onChange={(e) => setEditForm({ ...editForm, expiration_date: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Issuing Authority</label>
                    <input
                      type="text"
                      className="form-input"
                      value={editForm.issuing_authority}
                      onChange={(e) => setEditForm({ ...editForm, issuing_authority: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Reference Number</label>
                    <input
                      type="text"
                      className="form-input"
                      value={editForm.reference_number}
                      onChange={(e) => setEditForm({ ...editForm, reference_number: e.target.value })}
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea
                    className="form-textarea"
                    value={editForm.notes}
                    onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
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
        <div className="toast">{toast}</div>
      )}
    </div>
  )
}