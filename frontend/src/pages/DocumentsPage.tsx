import { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { get_documents, create_document, update_document, delete_document, get_students } from '../api-client'
import type { DocumentResponse, DocumentListParams, DocumentCreateRequest, DocumentUpdateRequest, StudentResponse } from '../types'
import { DOCUMENT_STATUS_OPTIONS, DOCUMENT_TYPE_OPTIONS } from '../types'

export default function DocumentsPage() {
  const [documents, setDocuments] = useState<DocumentResponse[]>([])
  const [students, setStudents] = useState<StudentResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [filters, setFilters] = useState<DocumentListParams>({})
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editingDocument, setEditingDocument] = useState<DocumentResponse | null>(null)
  const [createForm, setCreateForm] = useState<DocumentCreateRequest>({
    student_id: '',
    name: '',
    description: '',
    document_type: 'other',
    file_url: '',
    file_size: 0
  })
  const [editForm, setEditForm] = useState<DocumentUpdateRequest>({})
  const [submitting, setSubmitting] = useState(false)
  const [deleting, setDeleting] = useState<string | null>(null)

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

  const loadStudents = async () => {
    try {
      const response = await get_students()
      setStudents(response.items)
    } catch (err) {
      console.error('Failed to load students:', err)
    }
  }

  useEffect(() => {
    loadDocuments(filters)
  }, [filters])

  useEffect(() => {
    loadStudents()
  }, [])

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      const newDocument = await create_document(createForm)
      setDocuments(prev => [newDocument, ...prev])
      setShowCreateModal(false)
      setCreateForm({
        student_id: '',
        name: '',
        description: '',
        document_type: 'other',
        file_url: '',
        file_size: 0
      })
      setToast('Document created successfully')
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingDocument) return
    setSubmitting(true)
    try {
      const updatedDocument = await update_document(editingDocument.id, editForm)
      setDocuments(prev => prev.map(d => d.id === updatedDocument.id ? updatedDocument : d))
      setShowEditModal(false)
      setEditingDocument(null)
      setEditForm({})
      setToast('Document updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleEdit = (document: DocumentResponse) => {
    setEditingDocument(document)
    setEditForm({
      name: document.name,
      description: document.description,
      status: document.status,
      verification_notes: document.verification_notes
    })
    setShowEditModal(true)
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this document?')) return
    setDeleting(id)
    try {
      await delete_document(id)
      setDocuments(prev => prev.filter(d => d.id !== id))
      setToast('Document deleted successfully')
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setDeleting(null)
    }
  }

  const handleDownload = (fileUrl: string) => {
    window.open(fileUrl, '_blank')
  }

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 B'
    const k = 1024
    const sizes = ['B', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  const formatDate = (dateStr: string) => {
    return dateStr ? new Date(dateStr).toLocaleDateString() : '-'
  }

  const renderStatus = (status: string) => {
    return (
      <span className={`status-badge status-${status}`}>
        {status.replace('_', ' ')}
      </span>
    )
  }

  const getStudentName = (studentId: string) => {
    const student = students.find(s => s.id === studentId)
    return student ? `${student.first_name} ${student.last_name}` : studentId
  }

  const columns: Column<DocumentResponse>[] = [
    { key: 'name', header: 'Name' },
    { 
      key: 'document_type', 
      header: 'Type',
      render: (value) => String(value).replace('_', ' ')
    },
    { 
      key: 'status', 
      header: 'Status',
      render: (value) => renderStatus(String(value))
    },
    { 
      key: 'file_size', 
      header: 'Size',
      render: (value) => formatFileSize(Number(value))
    },
    { 
      key: 'uploaded_at', 
      header: 'Uploaded',
      render: (value) => formatDate(String(value))
    },
    { 
      key: 'student_id', 
      header: 'Student',
      render: (value) => getStudentName(String(value))
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button 
            className="btn btn-secondary btn-sm"
            onClick={() => handleDownload(row.file_url)}
          >
            Download
          </button>
          <button 
            className="btn btn-secondary btn-sm"
            onClick={() => handleEdit(row)}
          >
            Edit
          </button>
          <button 
            className="btn btn-secondary btn-sm"
            onClick={() => handleDelete(row.id)}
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
        <p className="page-description">Manage student documents and verification</p>
      </div>

      {error && <div className="error">{error}</div>}

      <div className="filters">
        <div className="filters-row">
          <div className="filter-group">
            <label className="filter-label">Student</label>
            <select
              className="filter-select"
              value={filters.student_id || ''}
              onChange={(e) => setFilters(prev => ({ 
                ...prev, 
                student_id: e.target.value || undefined 
              }))}
            >
              <option value="">All Students</option>
              {students.map(student => (
                <option key={student.id} value={student.id}>
                  {student.first_name} {student.last_name}
                </option>
              ))}
            </select>
          </div>
          <div className="filter-group">
            <label className="filter-label">Status</label>
            <select
              className="filter-select"
              value={filters.status || ''}
              onChange={(e) => setFilters(prev => ({ 
                ...prev, 
                status: e.target.value ? e.target.value as any : undefined 
              }))}
            >
              <option value="">All Statuses</option>
              {DOCUMENT_STATUS_OPTIONS.map(status => (
                <option key={status} value={status}>{status.replace('_', ' ')}</option>
              ))}
            </select>
          </div>
          <div className="filter-group">
            <label className="filter-label">Type</label>
            <select
              className="filter-select"
              multiple
              value={filters.document_type || []}
              onChange={(e) => {
                const values = Array.from(e.target.selectedOptions, option => option.value as any)
                setFilters(prev => ({ ...prev, document_type: values.length ? values : undefined }))
              }}
            >
              {DOCUMENT_TYPE_OPTIONS.map(type => (
                <option key={type} value={type}>{type.replace('_', ' ')}</option>
              ))}
            </select>
          </div>
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => loadDocuments(filters)}
          >
            Refresh
          </button>
        </div>
      </div>

      <DataTable
        data={documents}
        columns={columns}
        title="Documents"
        loading={loading}
        actions={
          <button 
            className="btn btn-primary"
            onClick={() => setShowCreateModal(true)}
          >
            + Upload Document
          </button>
        }
      />

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Upload Document</h2>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Student *</label>
                  <select
                    className="form-select"
                    value={createForm.student_id}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, student_id: e.target.value }))}
                    required
                  >
                    <option value="">Select student</option>
                    {students.map(student => (
                      <option key={student.id} value={student.id}>
                        {student.first_name} {student.last_name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.name}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, name: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-textarea"
                    value={createForm.description}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, description: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Type *</label>
                  <select
                    className="form-select"
                    value={createForm.document_type}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, document_type: e.target.value as any }))}
                    required
                  >
                    {DOCUMENT_TYPE_OPTIONS.map(type => (
                      <option key={type} value={type}>{type.replace('_', ' ')}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">File URL *</label>
                  <input
                    type="url"
                    className="form-input"
                    value={createForm.file_url}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, file_url: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">File Size (bytes)</label>
                  <input
                    type="number"
                    className="form-input"
                    value={createForm.file_size}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, file_size: Number(e.target.value) }))}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button 
                  type="button" 
                  className="btn btn-secondary"
                  onClick={() => setShowCreateModal(false)}
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="btn btn-primary"
                  disabled={submitting}
                >
                  {submitting ? 'Uploading...' : 'Upload Document'}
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
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.name || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, name: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-textarea"
                    value={editForm.description || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, description: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-select"
                    value={editForm.status || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, status: e.target.value as any }))}
                  >
                    <option value="">Select status</option>
                    {DOCUMENT_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status.replace('_', ' ')}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Verification Notes</label>
                  <textarea
                    className="form-textarea"
                    value={editForm.verification_notes || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, verification_notes: e.target.value }))}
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
                <button 
                  type="submit" 
                  className="btn btn-primary"
                  disabled={submitting}
                >
                  {submitting ? 'Updating...' : 'Update Document'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast" onClick={() => setToast(null)}>
          {toast}
        </div>
      )}
    </div>
  )
}