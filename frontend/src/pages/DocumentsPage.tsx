import { useState, useEffect } from 'react'
import { DataTable, type Column } from '../components/DataTable'
import { get_documents, get_employees, create_document, update_document, delete_document } from '../api-client'
import { DOCUMENT_TYPE_OPTIONS, DOCUMENT_STATUS_OPTIONS } from '../types'
import type { Document, DocumentListParams, CreateDocumentRequest, UpdateDocumentRequest, Employee } from '../types'

export function DocumentsPage() {
  const [documents, setDocuments] = useState<Document[]>([])
  const [employees, setEmployees] = useState<Employee[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [selectedDocument, setSelectedDocument] = useState<Document | null>(null)
  const [createForm, setCreateForm] = useState<CreateDocumentRequest>({
    employee_id: '',
    document_type: 'other',
    file_name: '',
    file_size: 0,
    expires_at: null
  })
  const [editForm, setEditForm] = useState<UpdateDocumentRequest | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  const [filters, setFilters] = useState<DocumentListParams>({
    employee_id: '',
    document_type: '',
    status: '',
  })

  const loadDocuments = async (params: DocumentListParams = filters) => {
    try {
      setLoading(true)
      const response = await get_documents(params)
      setDocuments(response.data)
      setError(null)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadEmployees = async () => {
    try {
      const response = await get_employees()
      setEmployees(response.data)
    } catch (e) {
      console.error('Failed to load employees:', e)
    }
  }

  useEffect(() => {
    loadDocuments()
    loadEmployees()
  }, [])

  useEffect(() => {
    const timer = setTimeout(() => {
      loadDocuments(filters)
    }, 300)
    
    return () => clearTimeout(timer)
  }, [filters])

  const getEmployeeName = (employeeId: string) => {
    const employee = employees.find(e => e.id === employeeId)
    return employee ? `${employee.first_name} ${employee.last_name}` : employeeId
  }

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newDocument = await create_document(createForm)
      setDocuments(prev => [newDocument, ...prev])
      setShowCreateModal(false)
      setCreateForm({
        employee_id: '',
        document_type: 'other',
        file_name: '',
        file_size: 0,
        expires_at: null
      })
      setToast('Document uploaded successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedDocument || !editForm) return
    
    try {
      const updatedDocument = await update_document(selectedDocument.id, editForm)
      setDocuments(prev => prev.map(doc => doc.id === updatedDocument.id ? updatedDocument : doc))
      setShowEditModal(false)
      setSelectedDocument(null)
      setEditForm(null)
      setToast('Document updated successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const handleDelete = async (document: Document) => {
    if (!window.confirm(`Delete document ${document.file_name}?`)) return
    
    try {
      await delete_document(document.id)
      setDocuments(prev => prev.filter(doc => doc.id !== document.id))
      setToast('Document deleted successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const handleStatusChange = async (document: Document, newStatus: string) => {
    try {
      const updated = await update_document(document.id, { status: newStatus as Document['status'] })
      setDocuments(prev => prev.map(doc => doc.id === updated.id ? updated : doc))
      setToast('Status updated successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const openEditModal = (document: Document) => {
    setSelectedDocument(document)
    setEditForm({
      status: document.status,
      verification_notes: document.verification_notes,
      expires_at: document.expires_at,
      verified_by: document.verified_by
    })
    setShowEditModal(true)
  }

  const handleDownload = (document: Document) => {
    if (document.file_url) {
      window.open(document.file_url, '_blank')
    }
  }

  const columns: Column<Document>[] = [
    { key: 'file_name', header: 'File Name' },
    {
      key: 'document_type',
      header: 'Type',
      render: (value) => (
        <span className={`status-pill document-${value}`}>
          {String(value).replace('_', ' ')}
        </span>
      )
    },
    {
      key: 'employee_id',
      header: 'Employee',
      render: (value) => getEmployeeName(String(value))
    },
    {
      key: 'status',
      header: 'Status',
      render: (_, row) => (
        <select
          value={row.status}
          onChange={(e) => handleStatusChange(row, e.target.value)}
          className={`status-pill status-${row.status}`}
        >
          {DOCUMENT_STATUS_OPTIONS.map(status => (
            <option key={status} value={status}>{status}</option>
          ))}
        </select>
      )
    },
    { key: 'expires_at', header: 'Expires At' },
    { key: 'verified_at', header: 'Verified At' },
    { key: 'created_at', header: 'Created' },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="icon-btn" onClick={() => handleDownload(row)}>
            📥
          </button>
          <button className="icon-btn" onClick={() => openEditModal(row)}>
            ✏️
          </button>
          <button className="icon-btn" onClick={() => handleDelete(row)}>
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
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          + Upload Document
        </button>
      </div>

      <div className="filters">
        <div className="form-group">
          <label className="form-label">Employee</label>
          <select
            className="form-select"
            value={filters.employee_id || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, employee_id: e.target.value }))}
          >
            <option value="">All Employees</option>
            {employees.map(employee => (
              <option key={employee.id} value={employee.id}>
                {employee.first_name} {employee.last_name}
              </option>
            ))}
          </select>
        </div>
        
        <div className="form-group">
          <label className="form-label">Document Type</label>
          <select
            className="form-select"
            value={filters.document_type || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, document_type: e.target.value }))}
          >
            <option value="">All Types</option>
            {DOCUMENT_TYPE_OPTIONS.map(type => (
              <option key={type} value={type}>{type.replace('_', ' ')}</option>
            ))}
          </select>
        </div>
        
        <div className="form-group">
          <label className="form-label">Status</label>
          <select
            className="form-select"
            value={filters.status || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value }))}
          >
            <option value="">All Statuses</option>
            {DOCUMENT_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
        
        <button className="refresh-btn" onClick={() => loadDocuments(filters)}>
          🔄 Refresh
        </button>
      </div>

      {error && (
        <div className="card">
          <p>Error: {error}</p>
        </div>
      )}

      <DataTable
        data={documents}
        columns={columns}
        loading={loading}
        emptyMessage="No documents found"
      />

      {showCreateModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Upload Document</h2>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Employee *</label>
                    <select
                      className="form-select"
                      required
                      value={createForm.employee_id}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, employee_id: e.target.value }))}
                    >
                      <option value="">Select Employee</option>
                      {employees.map(employee => (
                        <option key={employee.id} value={employee.id}>
                          {employee.first_name} {employee.last_name}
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
                      onChange={(e) => setCreateForm(prev => ({ ...prev, document_type: e.target.value as Document['document_type'] }))}
                    >
                      {DOCUMENT_TYPE_OPTIONS.map(type => (
                        <option key={type} value={type}>{type.replace('_', ' ')}</option>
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
                      onChange={(e) => setCreateForm(prev => ({ ...prev, file_name: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">File Size (bytes) *</label>
                    <input
                      type="number"
                      className="form-input"
                      required
                      min="0"
                      value={createForm.file_size}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, file_size: Number(e.target.value) }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Expiration Date</label>
                    <input
                      type="date"
                      className="form-input"
                      value={createForm.expires_at || ''}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, expires_at: e.target.value || null }))}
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

      {showEditModal && selectedDocument && editForm && (
        <div className="modal-overlay">
          <div className="modal">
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
                      value={editForm.status || ''}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, status: e.target.value as Document['status'] } : null)}
                    >
                      {DOCUMENT_STATUS_OPTIONS.map(status => (
                        <option key={status} value={status}>{status}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Verification Notes</label>
                    <textarea
                      className="form-input"
                      rows={3}
                      value={editForm.verification_notes || ''}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, verification_notes: e.target.value } : null)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Expiration Date</label>
                    <input
                      type="date"
                      className="form-input"
                      value={editForm.expires_at || ''}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, expires_at: e.target.value || null } : null)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Verified By</label>
                    <input
                      type="text"
                      className="form-input"
                      value={editForm.verified_by || ''}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, verified_by: e.target.value || null } : null)}
                    />
                  </div>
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
        <div className="toast">
          {toast}
          <button onClick={() => setToast(null)}>×</button>
        </div>
      )}
    </div>
  )
}