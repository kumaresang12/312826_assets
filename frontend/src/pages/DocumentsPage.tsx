import { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { get_documents, upload_document, update_document, delete_document, get_students } from '../api-client'
import type { DocumentResponse, DocumentRequest, DocumentsListParams, StudentResponse } from '../types'
import { DOCUMENT_TYPE_OPTIONS, DOCUMENT_STATUS_OPTIONS } from '../types'

export default function DocumentsPage() {
  const [documents, setDocuments] = useState<DocumentResponse[]>([])
  const [students, setStudents] = useState<StudentResponse[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [editingDocument, setEditingDocument] = useState<DocumentResponse | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [filters, setFilters] = useState<DocumentsListParams>({
    page: 1,
    page_size: 20
  })
  const [total, setTotal] = useState(0)
  const [form, setForm] = useState<DocumentRequest>({
    student_id: '',
    name: '',
    type: 'transcript',
    file_url: '',
    file_size: 0,
    mime_type: '',
    status: 'pending'
  })

  useEffect(() => {
    loadDocuments()
    loadStudents()
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 5000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const loadDocuments = async () => {
    setLoading(true)
    setError(null)
    try {
      const response = await get_documents(filters)
      setDocuments(response.documents)
      setTotal(response.total)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadStudents = async () => {
    try {
      const response = await get_students({ page_size: 1000 })
      setStudents(response.students)
    } catch (err) {
      console.error('Failed to load students:', err)
    }
  }

  const handleCreateDocument = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      const newDocument = await upload_document(form)
      setDocuments([newDocument, ...documents])
      setShowCreateModal(false)
      setForm({
        student_id: '',
        name: '',
        type: 'transcript',
        file_url: '',
        file_size: 0,
        mime_type: '',
        status: 'pending'
      })
      setToast('Document uploaded successfully')
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleUpdateDocument = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingDocument) return
    setSubmitting(true)
    try {
      const updatedDocument = await update_document(editingDocument.id, form)
      setDocuments(documents.map(d => d.id === editingDocument.id ? updatedDocument : d))
      setEditingDocument(null)
      setToast('Document updated successfully')
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleDeleteDocument = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this document?')) return
    try {
      await delete_document(id)
      setDocuments(documents.filter(d => d.id !== id))
      setToast('Document deleted successfully')
    } catch (err) {
      setError((err as Error).message)
    }
  }

  const openEditModal = (document: DocumentResponse) => {
    setEditingDocument(document)
    setForm({
      student_id: document.student_id,
      name: document.name,
      type: document.type,
      file_url: document.file_url,
      file_size: document.file_size || 0,
      mime_type: document.mime_type || '',
      status: document.status
    })
  }

  const closeModal = () => {
    setShowCreateModal(false)
    setEditingDocument(null)
    setForm({
      student_id: '',
      name: '',
      type: 'transcript',
      file_url: '',
      file_size: 0,
      mime_type: '',
      status: 'pending'
    })
  }

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 B'
    const k = 1024
    const sizes = ['B', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  const getStudentName = (studentId: string) => {
    const student = students.find(s => s.id === studentId)
    return student ? `${student.first_name} ${student.last_name}` : studentId
  }

  const columns: Column<DocumentResponse>[] = [
    { key: 'name', header: 'Name' },
    {
      key: 'student_id',
      header: 'Student',
      render: (value) => getStudentName(String(value))
    },
    { key: 'type', header: 'Type' },
    {
      key: 'status',
      header: 'Status',
      render: (value) => <span className={`status-pill status-${value}`}>{value}</span>
    },
    {
      key: 'file_size',
      header: 'Size',
      render: (value) => <span className="file-size">{formatFileSize(Number(value))}</span>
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
            className="button button-sm button-secondary"
            onClick={() => window.open(row.file_url, '_blank')}
          >
            Download
          </button>
          <button
            className="button button-sm button-secondary"
            onClick={() => openEditModal(row)}
          >
            Edit
          </button>
          <button
            className="button button-sm button-danger"
            onClick={() => handleDeleteDocument(row.id)}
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
        <p className="page-subtitle">Manage student document uploads and verification</p>
      </div>

      {error && (
        <div className="error">{error}</div>
      )}

      <div className="filters">
        <select
          className="select"
          value={filters.student_id || ''}
          onChange={(e) => setFilters({ ...filters, student_id: e.target.value || undefined, page: 1 })}
        >
          <option value="">All Students</option>
          {students.map(student => (
            <option key={student.id} value={student.id}>
              {student.first_name} {student.last_name}
            </option>
          ))}
        </select>
        <select
          className="select"
          value={filters.type || ''}
          onChange={(e) => setFilters({ ...filters, type: e.target.value || undefined, page: 1 })}
        >
          <option value="">All Types</option>
          {DOCUMENT_TYPE_OPTIONS.map(type => (
            <option key={type} value={type}>{type}</option>
          ))}
        </select>
        <select
          className="select"
          value={filters.status || ''}
          onChange={(e) => setFilters({ ...filters, status: e.target.value || undefined, page: 1 })}
        >
          <option value="">All Status</option>
          {DOCUMENT_STATUS_OPTIONS.map(status => (
            <option key={status} value={status}>{status}</option>
          ))}
        </select>
        <button
          className="button button-primary"
          onClick={() => setShowCreateModal(true)}
        >
          + Upload Document
        </button>
      </div>

      <div className="card">
        <DataTable
          data={documents}
          columns={columns}
          loading={loading}
          emptyMessage="No documents found"
        />
      </div>

      {(showCreateModal || editingDocument) && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">
                {editingDocument ? 'Edit Document' : 'Upload Document'}
              </h3>
              <button className="modal-close" onClick={closeModal}>×</button>
            </div>
            <form onSubmit={editingDocument ? handleUpdateDocument : handleCreateDocument}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Student</label>
                  <select
                    className="form-select"
                    value={form.student_id}
                    onChange={(e) => setForm({ ...form, student_id: e.target.value })}
                    required
                  >
                    <option value="">Select Student</option>
                    {students.map(student => (
                      <option key={student.id} value={student.id}>
                        {student.first_name} {student.last_name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">Document Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label required">Type</label>
                  <select
                    className="form-select"
                    value={form.type}
                    onChange={(e) => setForm({ ...form, type: e.target.value as any })}
                    required
                  >
                    {DOCUMENT_TYPE_OPTIONS.map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">File URL</label>
                  <input
                    type="url"
                    className="form-input"
                    value={form.file_url}
                    onChange={(e) => setForm({ ...form, file_url: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">File Size (bytes)</label>
                  <input
                    type="number"
                    className="form-input"
                    value={form.file_size}
                    onChange={(e) => setForm({ ...form, file_size: Number(e.target.value) })}
                    min="0"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">MIME Type</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.mime_type}
                    onChange={(e) => setForm({ ...form, mime_type: e.target.value })}
                    placeholder="e.g. application/pdf"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-select"
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value as any })}
                  >
                    {DOCUMENT_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="button button-secondary" onClick={closeModal}>
                  Cancel
                </button>
                <button type="submit" className="button button-primary" disabled={submitting}>
                  {submitting ? 'Saving...' : editingDocument ? 'Update' : 'Upload'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast toast-success">
          {toast}
        </div>
      )}
    </div>
  )
}