import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import DataTable from '../components/DataTable'
import { get_documents, get_students, create_document, update_document, delete_document } from '../api-client'
import type { DocumentResponse, DocumentRequest, DocumentListParams, DocumentUpdateRequest, StudentResponse, DocumentType, DocumentStatus } from '../types'
import { DOCUMENT_TYPE_OPTIONS, DOCUMENT_STATUS_OPTIONS } from '../types'

export default function DocumentsPage() {
  const [documents, setDocuments] = useState<DocumentResponse[]>([])
  const [students, setStudents] = useState<StudentResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [editingDocument, setEditingDocument] = useState<DocumentResponse | null>(null)
  const [filters, setFilters] = useState<DocumentListParams>({})
  const [searchParams] = useSearchParams()

  const [createForm, setCreateForm] = useState<DocumentRequest>({
    student_id: '',
    document_type: 'transcript' as DocumentType,
    file_name: '',
    file_url: '',
    file_size: 0,
    description: ''
  })

  const [editForm, setEditForm] = useState<DocumentUpdateRequest>({
    status: 'uploaded' as DocumentStatus,
    review_notes: ''
  })

  const loadDocuments = async (params: DocumentListParams = {}) => {
    try {
      setLoading(true)
      const data = await get_documents(params)
      setDocuments(data.documents)
      setError(null)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadStudents = async () => {
    try {
      const data = await get_students({ page_size: 100 })
      setStudents(data.students)
    } catch (e) {
      console.error('Error loading students:', e)
    }
  }

  useEffect(() => {
    const initialFilters: DocumentListParams = {}
    const status = searchParams.get('status')
    if (status && DOCUMENT_STATUS_OPTIONS.includes(status as DocumentStatus)) {
      initialFilters.status = status as DocumentStatus
    }
    setFilters(initialFilters)
    loadDocuments(initialFilters)
    loadStudents()
  }, [searchParams])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleFilterChange = (key: keyof DocumentListParams, value: string) => {
    const newFilters = { ...filters, [key]: value || undefined }
    setFilters(newFilters)
    loadDocuments(newFilters)
  }

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newDocument = await create_document(createForm)
      setDocuments([newDocument, ...documents])
      setShowCreateModal(false)
      setCreateForm({
        student_id: '',
        document_type: 'transcript' as DocumentType,
        file_name: '',
        file_url: '',
        file_size: 0,
        description: ''
      })
      setToast('Document uploaded successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingDocument) return
    try {
      const updatedDocument = await update_document(editingDocument.id, editForm)
      setDocuments(documents.map(d => d.id === editingDocument.id ? updatedDocument : d))
      setEditingDocument(null)
      setToast('Document updated successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const handleDelete = async (document: DocumentResponse) => {
    if (!window.confirm('Are you sure you want to delete this document?')) return
    try {
      await delete_document(document.id)
      setDocuments(documents.filter(d => d.id !== document.id))
      setToast('Document deleted successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const openEditModal = (document: DocumentResponse) => {
    setEditingDocument(document)
    setEditForm({
      status: document.status,
      review_notes: document.review_notes || ''
    })
  }

  const getStudentName = (studentId: string) => {
    const student = students.find(s => s.id === studentId)
    return student ? `${student.first_name} ${student.last_name}` : 'Unknown'
  }

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 B'
    const k = 1024
    const sizes = ['B', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i]
  }

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString()
  }

  const columns = [
    {
      key: 'file_name' as keyof DocumentResponse,
      header: 'File Name',
      render: (value: DocumentResponse[keyof DocumentResponse], row: DocumentResponse) => (
        <a href={row.file_url} target="_blank" rel="noopener noreferrer" className="document-link">
          {String(value)}
        </a>
      )
    },
    { key: 'document_type' as keyof DocumentResponse, header: 'Type' },
    {
      key: 'student_id' as keyof DocumentResponse,
      header: 'Student',
      render: (value: DocumentResponse[keyof DocumentResponse]) => getStudentName(String(value))
    },
    {
      key: 'status' as keyof DocumentResponse,
      header: 'Status',
      render: (value: DocumentResponse[keyof DocumentResponse]) => (
        <span className={`status-pill status-${value}`}>
          {String(value)}
        </span>
      )
    },
    {
      key: 'uploaded_at' as keyof DocumentResponse,
      header: 'Uploaded',
      render: (value: DocumentResponse[keyof DocumentResponse]) => formatDate(String(value))
    },
    {
      key: 'file_size' as keyof DocumentResponse,
      header: 'Size',
      render: (value: DocumentResponse[keyof DocumentResponse]) => (
        <span className="file-size">{formatFileSize(Number(value))}</span>
      )
    },
    {
      key: 'id' as keyof DocumentResponse,
      header: 'Actions',
      render: (value: DocumentResponse[keyof DocumentResponse], row: DocumentResponse) => (
        <div className="table-actions">
          <button className="btn btn-sm btn-secondary" onClick={() => openEditModal(row)}>
            Edit
          </button>
          <button className="btn btn-sm btn-secondary" onClick={() => handleDelete(row)}>
            Delete
          </button>
        </div>
      )
    }
  ]

  return (
    <div>
      {toast && <div className="toast">{toast}</div>}
      
      <div className="page-header">
        <h1 className="page-title">Documents</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-secondary" onClick={() => loadDocuments(filters)}>
            Refresh
          </button>
          <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
            + Upload Document
          </button>
        </div>
      </div>

      <div className="filters">
        <div className="form-group">
          <label className="form-label">Document Type</label>
          <select
            className="form-select"
            value={filters.document_type || ''}
            onChange={(e) => handleFilterChange('document_type', e.target.value)}
          >
            <option value="">All</option>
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
            onChange={(e) => handleFilterChange('status', e.target.value)}
          >
            <option value="">All</option>
            {DOCUMENT_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Student</label>
          <select
            className="form-select"
            value={filters.student_id || ''}
            onChange={(e) => handleFilterChange('student_id', e.target.value)}
          >
            <option value="">All Students</option>
            {students.map(student => (
              <option key={student.id} value={student.id}>
                {student.first_name} {student.last_name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && (
        <div className="card">
          <div className="card-body">Error: {error}</div>
        </div>
      )}

      <DataTable
        data={documents}
        columns={columns}
        loading={loading}
        emptyMessage="No documents found."
      />

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Upload Document</h2>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Student *</label>
                    <select
                      className="form-select"
                      required
                      value={createForm.student_id}
                      onChange={(e) => setCreateForm({...createForm, student_id: e.target.value})}
                    >
                      <option value="">Select Student</option>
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
                      className="form-select"
                      required
                      value={createForm.document_type}
                      onChange={(e) => setCreateForm({...createForm, document_type: e.target.value as DocumentType})}
                    >
                      {DOCUMENT_TYPE_OPTIONS.map(type => (
                        <option key={type} value={type}>{type}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">File Name *</label>
                    <input
                      type="text"
                      className="form-input"
                      required
                      value={createForm.file_name}
                      onChange={(e) => setCreateForm({...createForm, file_name: e.target.value})}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">File URL *</label>
                    <input
                      type="url"
                      className="form-input"
                      required
                      value={createForm.file_url}
                      onChange={(e) => setCreateForm({...createForm, file_url: e.target.value})}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">File Size (bytes)</label>
                    <input
                      type="number"
                      className="form-input"
                      min="0"
                      value={createForm.file_size}
                      onChange={(e) => setCreateForm({...createForm, file_size: Number(e.target.value)})}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Description</label>
                    <textarea
                      className="form-textarea"
                      value={createForm.description}
                      onChange={(e) => setCreateForm({...createForm, description: e.target.value})}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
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

      {editingDocument && (
        <div className="modal-overlay" onClick={() => setEditingDocument(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Document</h2>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select
                      className="form-select"
                      value={editForm.status}
                      onChange={(e) => setEditForm({...editForm, status: e.target.value as DocumentStatus})}
                    >
                      {DOCUMENT_STATUS_OPTIONS.map(status => (
                        <option key={status} value={status}>{status}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Review Notes</label>
                    <textarea
                      className="form-textarea"
                      value={editForm.review_notes}
                      onChange={(e) => setEditForm({...editForm, review_notes: e.target.value})}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setEditingDocument(null)}>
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
    </div>
  )
}