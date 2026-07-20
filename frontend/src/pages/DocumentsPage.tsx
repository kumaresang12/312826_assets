import { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { upload_document, initiate_signature } from '../api-client'
import type { DocumentResponse } from '../types'
import { DOCUMENT_TYPE_OPTIONS } from '../types'

function DocumentsPage() {
  const [documents, setDocuments] = useState<DocumentResponse[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [showUploadModal, setShowUploadModal] = useState(false)
  const [showSignModal, setShowSignModal] = useState(false)
  const [selectedDoc, setSelectedDoc] = useState<DocumentResponse | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [filters, setFilters] = useState({
    document_type: [] as string[],
    status: '',
    application_id: ''
  })

  const [uploadForm, setUploadForm] = useState({
    application_id: '',
    document_type: 'identity' as any,
    file: null as File | null
  })

  const [signForm, setSignForm] = useState({
    signer_email: ''
  })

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
    formData.append('file', uploadForm.file)
    formData.append('application_id', uploadForm.application_id)
    formData.append('document_type', uploadForm.document_type)

    try {
      const newDoc = await upload_document(formData)
      setDocuments(prev => [newDoc, ...prev])
      setShowUploadModal(false)
      setToast('Document uploaded successfully')
      setUploadForm({
        application_id: '',
        document_type: 'identity',
        file: null
      })
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleSignature = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedDoc) return

    try {
      const result = await initiate_signature(selectedDoc.id, signForm)
      window.open(result.signature_url, '_blank')
      setShowSignModal(false)
      setToast('Signature process initiated')
      setSignForm({ signer_email: '' })
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const openSignModal = (doc: DocumentResponse) => {
    setSelectedDoc(doc)
    setShowSignModal(true)
  }

  const handleTypeFilterChange = (type: string, checked: boolean) => {
    setFilters(prev => {
      const newTypes = prev.document_type || []
      if (checked) {
        return { ...prev, document_type: [...newTypes, type] }
      } else {
        return { ...prev, document_type: newTypes.filter(t => t !== type) }
      }
    })
  }

  const columns: Column<DocumentResponse>[] = [
    {
      key: 'document_type',
      header: 'Type',
      render: (value) => String(value).replace(/_/g, ' ')
    },
    { key: 'file_name', header: 'File Name' },
    {
      key: 'status',
      header: 'Status',
      render: (value) => <span className={`status-pill status-${value}`}>{String(value)}</span>
    },
    { 
      key: 'application_id', 
      header: 'Application',
      render: (value) => String(value).substring(0, 8) + '...'
    },
    {
      key: 'file_size',
      header: 'Size',
      render: (value) => `${(Number(value) / 1024 / 1024).toFixed(2)} MB`
    },
    {
      key: 'created_at',
      header: 'Uploaded',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button 
            className="icon-btn" 
            onClick={() => window.open(row.upload_url, '_blank')}
            title="Download"
          >
            📥
          </button>
          {row.status === 'verified' && (
            <button
              className="btn btn-primary"
              onClick={() => openSignModal(row)}
            >
              Sign
            </button>
          )}
        </div>
      )
    }
  ]

  const filteredDocuments = documents.filter(doc => {
    if (filters.document_type.length > 0 && !filters.document_type.includes(doc.document_type)) {
      return false
    }
    if (filters.status && doc.status !== filters.status) {
      return false
    }
    if (filters.application_id && !doc.application_id.toLowerCase().includes(filters.application_id.toLowerCase())) {
      return false
    }
    return true
  })

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Document Management</h1>
        <button className="btn btn-primary" onClick={() => setShowUploadModal(true)}>
          + Upload Document
        </button>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Document Type</label>
          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
            {DOCUMENT_TYPE_OPTIONS.map(type => (
              <label key={type} style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                <input
                  type="checkbox"
                  checked={filters.document_type.includes(type)}
                  onChange={(e) => handleTypeFilterChange(type, e.target.checked)}
                />
                {type.replace(/_/g, ' ')}
              </label>
            ))}
          </div>
        </div>

        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="form-select"
            value={filters.status}
            onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value }))}
          >
            <option value="">All Statuses</option>
            <option value="uploaded">Uploaded</option>
            <option value="processing">Processing</option>
            <option value="verified">Verified</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>

        <div className="filter-group">
          <label className="filter-label">Application ID</label>
          <input
            type="text"
            className="form-input"
            placeholder="Search by application ID..."
            value={filters.application_id}
            onChange={(e) => setFilters(prev => ({ ...prev, application_id: e.target.value }))}
          />
        </div>
      </div>

      <div className="card">
        <DataTable
          data={filteredDocuments}
          columns={columns}
          loading={loading}
          error={error}
          emptyMessage="No documents found"
        />
      </div>

      {showUploadModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Upload Document</h2>
              <button 
                className="modal-close"
                onClick={() => setShowUploadModal(false)}
              >
                ×
              </button>
            </div>
            <form onSubmit={handleUpload}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Application ID</label>
                  <input
                    type="text"
                    className="form-input"
                    value={uploadForm.application_id}
                    onChange={(e) => setUploadForm({...uploadForm, application_id: e.target.value})}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label required">Document Type</label>
                  <select
                    className="form-select"
                    value={uploadForm.document_type}
                    onChange={(e) => setUploadForm({...uploadForm, document_type: e.target.value as any})}
                    required
                  >
                    {DOCUMENT_TYPE_OPTIONS.map(type => (
                      <option key={type} value={type}>{type.replace(/_/g, ' ')}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label required">File</label>
                  <input
                    type="file"
                    className="form-input"
                    accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                    onChange={(e) => setUploadForm({...uploadForm, file: e.target.files?.[0] || null})}
                    required
                  />
                  <small style={{ color: 'var(--text-secondary)', fontSize: '12px' }}>
                    Accepted formats: PDF, JPG, PNG, DOC, DOCX
                  </small>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowUploadModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={!uploadForm.file}>
                  Upload Document
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showSignModal && selectedDoc && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Initiate E-Signature</h2>
              <button 
                className="modal-close"
                onClick={() => {
                  setShowSignModal(false)
                  setSelectedDoc(null)
                }}
              >
                ×
              </button>
            </div>
            <form onSubmit={handleSignature}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Document</label>
                  <div>{selectedDoc.file_name}</div>
                </div>

                <div className="form-group">
                  <label className="form-label required">Signer Email</label>
                  <input
                    type="email"
                    className="form-input"
                    value={signForm.signer_email}
                    onChange={(e) => setSignForm({ signer_email: e.target.value })}
                    required
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button 
                  type="button" 
                  className="btn btn-secondary" 
                  onClick={() => {
                    setShowSignModal(false)
                    setSelectedDoc(null)
                  }}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Initiate Signature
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

export default DocumentsPage