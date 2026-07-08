import { useState, useEffect } from 'react'
import type { DocumentResponse, CreateDocumentInput, DocumentType } from '../types'
import { DOCUMENT_TYPE_OPTIONS } from '../types'
import { get_documents, upload_document, delete_document } from '../api-client'
import DataTable, { Column } from '../components/DataTable'

export default function DocumentsPage() {
  const [documents, setDocuments] = useState<DocumentResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [showUploadModal, setShowUploadModal] = useState(false)
  const [filters, setFilters] = useState({
    loan_application_id: 'sample-application-id', // In real app, this would come from route/context
    document_type: undefined as DocumentType | undefined
  })
  const [formData, setFormData] = useState<CreateDocumentInput>({
    loan_application_id: 'sample-application-id',
    document_type: 'government_id',
    filename: ''
  })
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [uploading, setUploading] = useState(false)
  const [deleting, setDeleting] = useState<string | null>(null)

  useEffect(() => {
    loadDocuments()
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 5000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const loadDocuments = async () => {
    try {
      setLoading(true)
      const docs = await get_documents(filters)
      setDocuments(docs)
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedFile) return

    try {
      setUploading(true)
      const uploadData = {
        ...formData,
        filename: selectedFile.name
      }
      const response = await upload_document(uploadData)
      
      // In a real app, you would upload the file to the presigned URL
      // For now, we'll just add a mock document to the list
      const newDoc: DocumentResponse = {
        id: response.document_id,
        loan_application_id: formData.loan_application_id,
        document_type: formData.document_type,
        filename: selectedFile.name,
        file_size: selectedFile.size,
        status: 'uploaded',
        download_url: null,
        created_at: new Date().toISOString()
      }
      
      setDocuments(prev => [...prev, newDoc])
      setShowUploadModal(false)
      setSelectedFile(null)
      setFormData({
        loan_application_id: 'sample-application-id',
        document_type: 'government_id',
        filename: ''
      })
      setToast('Document uploaded successfully')
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setUploading(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this document?')) {
      return
    }

    try {
      setDeleting(id)
      await delete_document(id)
      setDocuments(prev => prev.filter(d => d.id !== id))
      setToast('Document deleted successfully')
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setDeleting(null)
    }
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      setSelectedFile(file)
      setFormData(prev => ({ ...prev, filename: file.name }))
    }
  }

  const columns: Column<DocumentResponse>[] = [
    { key: 'filename', header: 'Filename' },
    { 
      key: 'document_type', 
      header: 'Type',
      render: (value) => String(value).replace('_', ' ')
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => (
        <span className={`badge badge-${value}`}>
          {String(value)}
        </span>
      )
    },
    { 
      key: 'file_size', 
      header: 'Size',
      render: (value) => value ? `${Math.round(Number(value) / 1024)} KB` : '-'
    },
    { 
      key: 'created_at', 
      header: 'Uploaded',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, document) => (
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          {document.download_url && (
            <a
              href={document.download_url}
              className="btn btn-sm btn-secondary"
              target="_blank"
              rel="noopener noreferrer"
            >
              Download
            </a>
          )}
          <button
            onClick={() => handleDelete(document.id)}
            className="btn btn-sm btn-danger"
            disabled={deleting === document.id}
          >
            {deleting === document.id ? 'Deleting...' : 'Delete'}
          </button>
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Documents</h1>
        <p className="page-subtitle">Manage loan application documents</p>
      </div>

      <div className="filters">
        <div className="form-group">
          <label className="form-label">Document Type</label>
          <select
            className="form-select"
            value={filters.document_type || ''}
            onChange={(e) => setFilters(prev => ({ 
              ...prev, 
              document_type: e.target.value as DocumentType || undefined 
            }))}
          >
            <option value="">All Types</option>
            {DOCUMENT_TYPE_OPTIONS.map(type => (
              <option key={type} value={type}>
                {type.replace('_', ' ')}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Documents</h2>
          <button 
            onClick={() => setShowUploadModal(true)}
            className="btn"
          >
            Upload Document
          </button>
        </div>
        <div className="card-content">
          <DataTable
            data={documents}
            columns={columns}
            loading={loading}
            emptyMessage="No documents found."
          />
        </div>
      </div>

      {showUploadModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Upload Document</h3>
            </div>
            <form onSubmit={handleUpload}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Document Type *</label>
                  <select
                    className="form-select"
                    value={formData.document_type}
                    onChange={(e) => setFormData(prev => ({ 
                      ...prev, 
                      document_type: e.target.value as DocumentType 
                    }))}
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
                  <label className="form-label">File *</label>
                  <input
                    type="file"
                    className="form-input"
                    onChange={handleFileChange}
                    accept=".pdf,.jpg,.jpeg,.png"
                    required
                  />
                  {selectedFile && (
                    <p style={{ marginTop: '0.5rem', color: 'var(--text-muted)', fontSize: '0.875rem' }}>
                      Selected: {selectedFile.name} ({Math.round(selectedFile.size / 1024)} KB)
                    </p>
                  )}
                </div>
              </div>
              <div className="modal-footer">
                <button 
                  type="button" 
                  onClick={() => setShowUploadModal(false)}
                  className="btn btn-secondary"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="btn"
                  disabled={uploading || !selectedFile}
                >
                  {uploading ? 'Uploading...' : 'Upload'}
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