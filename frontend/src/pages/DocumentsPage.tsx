import { useState, useEffect } from 'react'
import DataTable from '../components/DataTable'
import { get_documents, create_document, update_document, delete_document, get_projects } from '../api-client'
import { DOCUMENT_TYPE_OPTIONS } from '../types'
import type { DocumentResponse, DocumentRequest, DocumentListParams, ProjectResponse } from '../types'
import type { Column } from '../components/DataTable'

export default function DocumentsPage() {
  const [documents, setDocuments] = useState<DocumentResponse[]>([])
  const [projects, setProjects] = useState<ProjectResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filters, setFilters] = useState<DocumentListParams>({})
  const [showModal, setShowModal] = useState(false)
  const [editingDocument, setEditingDocument] = useState<DocumentResponse | null>(null)
  const [form, setForm] = useState<DocumentRequest>({
    name: '',
    description: '',
    project_id: '',
    type: 'requirement',
    content: '',
    file_url: null
  })
  const [toast, setToast] = useState<string | null>(null)
  const [actionLoading, setActionLoading] = useState<string | null>(null)

  const loadDocuments = async (params: DocumentListParams = {}) => {
    try {
      setLoading(true)
      const response = await get_documents(params)
      setDocuments(response.data)
      setError(null)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadProjects = async () => {
    try {
      const response = await get_projects()
      setProjects(response.data)
    } catch (err) {
      console.error('Failed to load projects:', err)
    }
  }

  useEffect(() => {
    loadDocuments(filters)
  }, [filters])

  useEffect(() => {
    loadProjects()
  }, [])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const formatFileSize = (bytes: number | null): string => {
    if (!bytes) return 'N/A'
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setActionLoading('submit')

    try {
      if (editingDocument) {
        const updated = await update_document(editingDocument.id, form)
        setToast('Document updated successfully')
        setDocuments(documents.map(d => d.id === editingDocument.id ? updated : d))
      } else {
        const newDocument = await create_document(form)
        setToast('Document created successfully')
        setDocuments([...documents, newDocument])
      }
      setShowModal(false)
      setEditingDocument(null)
      setForm({
        name: '',
        description: '',
        project_id: '',
        type: 'requirement',
        content: '',
        file_url: null
      })
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setActionLoading(null)
    }
  }

  const handleEdit = (document: DocumentResponse) => {
    setEditingDocument(document)
    setForm({
      name: document.name,
      description: document.description || '',
      project_id: document.project_id,
      type: document.type,
      content: document.content || '',
      file_url: document.file_url
    })
    setShowModal(true)
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this document?')) return
    
    setActionLoading(id)
    try {
      await delete_document(id)
      setDocuments(documents.filter(d => d.id !== id))
      setToast('Document deleted successfully')
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setActionLoading(null)
    }
  }

  const handleDownload = (fileUrl: string | null) => {
    if (fileUrl) {
      window.open(fileUrl, '_blank')
    }
  }

  const columns: Column<DocumentResponse>[] = [
    {
      key: 'name',
      header: 'Name',
      render: (name: DocumentResponse[keyof DocumentResponse], document: DocumentResponse) => (
        <button
          className="action-btn"
          onClick={() => handleDownload(document.file_url)}
          style={{ textAlign: 'left', padding: 0, color: 'var(--primary-color)' }}
        >
          {String(name)}
        </button>
      )
    },
    { key: 'project_name', header: 'Project' },
    {
      key: 'type',
      header: 'Type',
      render: (type: DocumentResponse[keyof DocumentResponse]) => (
        <span className={`badge badge-${type}`}>
          {String(type)}
        </span>
      )
    },
    {
      key: 'file_size',
      header: 'Size',
      render: (size: DocumentResponse[keyof DocumentResponse]) => formatFileSize(size as number | null)
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (date: DocumentResponse[keyof DocumentResponse]) => new Date(String(date)).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_: DocumentResponse[keyof DocumentResponse], document: DocumentResponse) => (
        <div className="actions">
          {document.file_url && (
            <button
              className="action-btn"
              onClick={() => handleDownload(document.file_url)}
              title="Download"
            >
              📥
            </button>
          )}
          <button
            className="action-btn"
            onClick={() => handleEdit(document)}
            disabled={actionLoading === document.id}
          >
            ✏️
          </button>
          <button
            className="action-btn"
            onClick={() => handleDelete(document.id)}
            disabled={actionLoading === document.id}
          >
            🗑️
          </button>
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Documents</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>
          + Add Document
        </button>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input
            type="text"
            className="filter-input"
            placeholder="Search documents..."
            value={filters.search || ''}
            onChange={(e) => setFilters({ ...filters, search: e.target.value })}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Project</label>
          <select
            className="filter-input"
            value={filters.project_id || ''}
            onChange={(e) => setFilters({ ...filters, project_id: e.target.value })}
          >
            <option value="">All Projects</option>
            {projects.map(project => (
              <option key={project.id} value={project.id}>{project.name}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Type</label>
          <select
            className="filter-input"
            value={filters.type || ''}
            onChange={(e) => setFilters({ ...filters, type: e.target.value as any })}
          >
            <option value="">All Types</option>
            {DOCUMENT_TYPE_OPTIONS.map(type => (
              <option key={type} value={type}>{type}</option>
            ))}
          </select>
        </div>
      </div>

      <DataTable data={documents} columns={columns} loading={loading} error={error} />

      {showModal && (
        <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && setShowModal(false)}>
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">{editingDocument ? 'Edit Document' : 'Create Document'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label">Name *</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-input form-textarea"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Project *</label>
                <select
                  className="form-input"
                  value={form.project_id}
                  onChange={(e) => setForm({ ...form, project_id: e.target.value })}
                  required
                >
                  <option value="">Select Project</option>
                  {projects.map(project => (
                    <option key={project.id} value={project.id}>{project.name}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Type *</label>
                <select
                  className="form-input"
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
                <label className="form-label">Content</label>
                <textarea
                  className="form-input form-textarea"
                  value={form.content}
                  onChange={(e) => setForm({ ...form, content: e.target.value })}
                  rows={6}
                />
              </div>
              <div className="form-group">
                <label className="form-label">File URL</label>
                <input
                  type="url"
                  className="form-input"
                  value={form.file_url || ''}
                  onChange={(e) => setForm({ ...form, file_url: e.target.value || null })}
                  placeholder="https://example.com/file.pdf"
                />
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={actionLoading === 'submit'}>
                  {actionLoading === 'submit' ? 'Saving...' : (editingDocument ? 'Update' : 'Create')}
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