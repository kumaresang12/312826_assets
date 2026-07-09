import { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { get_documents, upload_document, validate_document, get_candidates } from '../api-client'
import type { DocumentResponse, DocumentListParams, CandidateResponse } from '../types'
import { DOCUMENT_TYPE_OPTIONS, VALIDATION_STATUS_OPTIONS } from '../types'

export default function DocumentsPage() {
  const [documents, setDocuments] = useState<DocumentResponse[]>([])
  const [candidates, setCandidates] = useState<CandidateResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState<DocumentListParams>({})
  const [showUploadModal, setShowUploadModal] = useState(false)
  const [showValidateModal, setShowValidateModal] = useState(false)
  const [validatingDocument, setValidatingDocument] = useState<DocumentResponse | null>(null)
  const [uploadForm, setUploadForm] = useState({
    file: null as File | null,
    candidate_id: '',
    document_type: 'id_document'
  })
  const [validateForm, setValidateForm] = useState({
    validation_status: 'valid' as 'valid' | 'invalid',
    notes: ''
  })
  const [toast, setToast] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const loadDocuments = async (params: DocumentListParams = {}) => {
    try {
      setLoading(true)
      const response = await get_documents(params)
      setDocuments(response.items)
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadCandidates = async () => {
    try {
      const response = await get_candidates()
      setCandidates(response.items)
    } catch (error) {
      console.error('Failed to load candidates:', error)
    }
  }

  useEffect(() => {
    loadDocuments(filters)
  }, [filters])

  useEffect(() => {
    loadCandidates()
  }, [])

  const handleFilterChange = (key: keyof DocumentListParams, value: string) => {
    setFilters(prev => ({
      ...prev,
      [key]: value === '' ? undefined : value
    }))
  }

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!uploadForm.file || !uploadForm.candidate_id) return
    setSubmitting(true)
    try {
      const formData = new FormData()
      formData.append('file', uploadForm.file)
      formData.append('candidate_id', uploadForm.candidate_id)
      formData.append('document_type', uploadForm.document_type)
      
      const newDocument = await upload_document(formData)
      setDocuments(prev => [newDocument, ...prev])
      setShowUploadModal(false)
      setUploadForm({
        file: null,
        candidate_id: '',
        document_type: 'id_document'
      })
      setToast('Document uploaded successfully')
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleValidateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!validatingDocument) return
    setSubmitting(true)
    try {
      const updatedDocument = await validate_document(validatingDocument.id, validateForm)
      setDocuments(prev => prev.map(d => d.id === updatedDocument.id ? updatedDocument : d))
      setShowValidateModal(false)
      setValidatingDocument(null)
      setValidateForm({ validation_status: 'valid', notes: '' })
      setToast('Document validation updated')
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleValidate = (document: DocumentResponse) => {
    setValidatingDocument(document)
    setValidateForm({
      validation_status: 'valid',
      notes: document.validation_notes || ''
    })
    setShowValidateModal(true)
  }

  const getCandidateName = (candidateId: string) => {
    const candidate = candidates.find(c => c.id === candidateId)
    return candidate ? `${candidate.first_name} ${candidate.last_name}` : 'Unknown'
  }

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 B'
    const k = 1024
    const sizes = ['B', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  const columns: Column<DocumentResponse>[] = [
    {
      key: 'candidate_id',
      header: 'Candidate',
      render: (value) => getCandidateName(value as string)
    },
    {
      key: 'document_type',
      header: 'Type',
      render: (value) => (value as string).replace('_', ' ')
    },
    { key: 'filename', header: 'Filename' },
    {
      key: 'validation_status',
      header: 'Status',
      render: (value) => (
        <span className={`status-pill status-${value}`}>
          {(value as string).replace('_', ' ')}
        </span>
      )
    },
    {
      key: 'confidence_score',
      header: 'Confidence',
      render: (value) => value ? `${Math.round(Number(value) * 100)}%` : 'N/A'
    },
    {
      key: 'created_at',
      header: 'Uploaded',
      render: (value) => new Date(value as string).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <button onClick={() => handleValidate(row)} className="btn btn-sm btn-secondary">
          Validate
        </button>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Documents</h1>
        <p className="page-description">Document validation and management dashboard</p>
      </div>

      <div className="card">
        <div className="filters">
          <div className="filter-group">
            <label className="filter-label">Candidate</label>
            <select
              className="select"
              value={filters.candidate_id || ''}
              onChange={(e) => handleFilterChange('candidate_id', e.target.value)}
            >
              <option value="">All candidates</option>
              {candidates.map(candidate => (
                <option key={candidate.id} value={candidate.id}>
                  {candidate.first_name} {candidate.last_name}
                </option>
              ))}
            </select>
          </div>
          <div className="filter-group">
            <label className="filter-label">Status</label>
            <select
              className="select"
              value={filters.validation_status || ''}
              onChange={(e) => handleFilterChange('validation_status', e.target.value)}
            >
              <option value="">All statuses</option>
              {VALIDATION_STATUS_OPTIONS.map(status => (
                <option key={status} value={status}>{status.replace('_', ' ')}</option>
              ))}
            </select>
          </div>
          <button onClick={() => setShowUploadModal(true)} className="btn btn-primary">
            + Upload Document
          </button>
          <button onClick={() => loadDocuments(filters)} className="btn btn-secondary">
            Refresh
          </button>
        </div>
        <DataTable data={documents} columns={columns} loading={loading} />
      </div>

      {showUploadModal && (
        <div className="modal-overlay" onClick={() => setShowUploadModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Upload Document</h2>
            </div>
            <form onSubmit={handleUploadSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">File <span className="form-required">*</span></label>
                  <input
                    type="file"
                    className="form-input"
                    onChange={(e) => setUploadForm(prev => ({ ...prev, file: e.target.files?.[0] || null }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Candidate <span className="form-required">*</span></label>
                  <select
                    className="form-select"
                    value={uploadForm.candidate_id}
                    onChange={(e) => setUploadForm(prev => ({ ...prev, candidate_id: e.target.value }))}
                    required
                  >
                    <option value="">Select candidate...</option>
                    {candidates.map(candidate => (
                      <option key={candidate.id} value={candidate.id}>
                        {candidate.first_name} {candidate.last_name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Document Type <span className="form-required">*</span></label>
                  <select
                    className="form-select"
                    value={uploadForm.document_type}
                    onChange={(e) => setUploadForm(prev => ({ ...prev, document_type: e.target.value }))}
                  >
                    {DOCUMENT_TYPE_OPTIONS.map(type => (
                      <option key={type} value={type}>{type.replace('_', ' ')}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" onClick={() => setShowUploadModal(false)} className="btn btn-secondary">
                  Cancel
                </button>
                <button type="submit" disabled={submitting || !uploadForm.file || !uploadForm.candidate_id} className="btn btn-primary">
                  {submitting ? 'Uploading...' : 'Upload'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showValidateModal && validatingDocument && (
        <div className="modal-overlay" onClick={() => setShowValidateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Validate Document</h2>
            </div>
            <form onSubmit={handleValidateSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Document</label>
                  <p>{validatingDocument.filename}</p>
                </div>
                <div className="form-group">
                  <label className="form-label">Validation Status <span className="form-required">*</span></label>
                  <select
                    className="form-select"
                    value={validateForm.validation_status}
                    onChange={(e) => setValidateForm(prev => ({ ...prev, validation_status: e.target.value as 'valid' | 'invalid' }))}
                  >
                    <option value="valid">Valid</option>
                    <option value="invalid">Invalid</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea
                    className="form-textarea"
                    value={validateForm.notes}
                    onChange={(e) => setValidateForm(prev => ({ ...prev, notes: e.target.value }))}
                    placeholder="Add validation notes..."
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" onClick={() => setShowValidateModal(false)} className="btn btn-secondary">
                  Cancel
                </button>
                <button type="submit" disabled={submitting} className="btn btn-primary">
                  {submitting ? 'Updating...' : 'Update'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('success') ? 'toast-success' : 'toast-error'}`}>
          {toast}
          <button onClick={() => setToast(null)} style={{ marginLeft: '1rem', background: 'none', border: 'none' }}>×</button>
        </div>
      )}
    </div>
  )
}