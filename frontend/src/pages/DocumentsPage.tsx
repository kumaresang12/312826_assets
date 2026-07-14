import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import DataTable, { Column } from '../components/DataTable'
import { get_documents, upload_document, update_document_status, get_students } from '../api-client'
import type { Document, DocumentsListParams, Student } from '../types'
import { DOCUMENT_TYPE_OPTIONS, DOCUMENT_STATUS_OPTIONS } from '../types'

interface DocumentWithStudent extends Document {
  student?: Student;
}

function DocumentsPage() {
  const navigate = useNavigate()
  const [documents, setDocuments] = useState<DocumentWithStudent[]>([])
  const [students, setStudents] = useState<Student[]>([])
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState<string | null>(null)
  const [showUploadModal, setShowUploadModal] = useState(false)
  const [running, setRunning] = useState<string | null>(null)
  
  const [filters, setFilters] = useState<DocumentsListParams>({
    page: 1,
    page_size: 20
  })
  
  const [uploadForm, setUploadForm] = useState({
    student_id: '',
    document_type: 'transcript' as const,
    file: null as File | null,
    description: ''
  })

  const loadDocuments = async (params: DocumentsListParams = filters) => {
    try {
      setLoading(true)
      const [documentsResponse, studentsResponse] = await Promise.all([
        get_documents(params),
        get_students({ page: 1, page_size: 1000 })
      ])
      
      const documentsWithStudents = documentsResponse.items.map(document => ({
        ...document,
        student: studentsResponse.items.find(s => s.id === document.student_id)
      }))
      
      setDocuments(documentsWithStudents)
      setStudents(studentsResponse.items)
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadDocuments(filters)
  }, [filters])

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!uploadForm.file) return
    
    try {
      const formData = new FormData()
      formData.append('file', uploadForm.file)
      formData.append('student_id', uploadForm.student_id)
      formData.append('document_type', uploadForm.document_type)
      if (uploadForm.description) {
        formData.append('description', uploadForm.description)
      }
      
      const newDocument = await upload_document(formData)
      const student = students.find(s => s.id === newDocument.student_id)
      setDocuments([{ ...newDocument, student }, ...documents])
      setShowUploadModal(false)
      setUploadForm({ student_id: '', document_type: 'transcript', file: null, description: '' })
      setToast('Document uploaded successfully')
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const handleStatusUpdate = async (documentId: string, status: string, notes?: string) => {
    setRunning(documentId)
    try {
      const updatedDocument = await update_document_status(documentId, { 
        status, 
        verification_notes: notes 
      })
      setDocuments(documents.map(d => d.id === updatedDocument.id ? { ...updatedDocument, student: d.student } : d))
      setToast('Document status updated successfully')
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setRunning(null)
    }
  }

  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case 'pending': return 'badge-gray'
      case 'verified': return 'badge-green'
      case 'rejected': return 'badge-red'
      case 'expired': return 'badge-orange'
      default: return 'badge-gray'
    }
  }

  const columns: Column<DocumentWithStudent>[] = [
    {
      key: 'student_id',
      header: 'Student',
      render: (_, row) => (
        <button
          className="btn btn-sm btn-secondary"
          onClick={() => navigate(`/students/${row.student_id}`)}
        >
          {row.student ? `${row.student.first_name} ${row.student.last_name}` : 'Unknown'}
        </button>
      )
    },
    { key: 'document_type', header: 'Type' },
    {
      key: 'filename',
      header: 'Filename',
      render: (value) => (
        <button
          className="btn btn-sm btn-secondary"
          onClick={() => window.open('#', '_blank')}
          title="Download document"
        >
          {String(value)}
        </button>
      )
    },
    {
      key: 'status',
      header: 'Status',
      render: (value, row) => (
        <select
          className={`badge ${getStatusBadgeClass(String(value))}`}
          value={String(value)}
          onChange={(e) => handleStatusUpdate(row.id, e.target.value)}
          disabled={running === row.id}
          style={{ border: 'none', background: 'transparent', color: 'inherit' }}
        >
          {DOCUMENT_STATUS_OPTIONS.map(status => (
            <option key={status} value={status}>{status}</option>
          ))}
        </select>
      )
    },
    {
      key: 'verified_by',
      header: 'Verified By',
      render: (value) => String(value || 'N/A')
    },
    {
      key: 'verification_notes',
      header: 'Notes',
      render: (value) => value ? (
        <button
          className="btn btn-sm btn-secondary"
          title={String(value)}
        >
          📄
        </button>
      ) : null
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => new Date(String(value)).toLocaleDateString()
    }
  ]

  return (
    <>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Student</label>
          <select
            className="select"
            value={filters.student_id || ''}
            onChange={(e) => setFilters({ ...filters, student_id: e.target.value, page: 1 })}
          >
            <option value="">All students</option>
            {students.map(student => (
              <option key={student.id} value={student.id}>
                {student.first_name} {student.last_name}
              </option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Document Type</label>
          <select
            className="select"
            value={filters.document_type || ''}
            onChange={(e) => setFilters({ ...filters, document_type: e.target.value as any, page: 1 })}
          >
            <option value="">All types</option>
            {DOCUMENT_TYPE_OPTIONS.map(type => (
              <option key={type} value={type}>{type.replace('_', ' ')}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="select"
            value={filters.status || ''}
            onChange={(e) => setFilters({ ...filters, status: e.target.value as any, page: 1 })}
          >
            <option value="">All statuses</option>
            {DOCUMENT_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
        <button
          className="btn btn-secondary"
          onClick={() => loadDocuments(filters)}
        >
          Refresh
        </button>
        <button
          className="btn btn-primary"
          onClick={() => setShowUploadModal(true)}
        >
          + Upload Document
        </button>
      </div>

      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Documents</h3>
        </div>
        <div className="card-content">
          <DataTable
            data={documents}
            columns={columns}
            loading={loading}
          />
        </div>
      </div>

      {showUploadModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Upload Document</h3>
              <button className="close-btn" onClick={() => setShowUploadModal(false)}>×</button>
            </div>
            <form onSubmit={handleUploadSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Student</label>
                  <select
                    className="select"
                    required
                    value={uploadForm.student_id}
                    onChange={(e) => setUploadForm({ ...uploadForm, student_id: e.target.value })}
                  >
                    <option value="">Select student</option>
                    {students.map(student => (
                      <option key={student.id} value={student.id}>
                        {student.first_name} {student.last_name} ({student.email})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">Document Type</label>
                  <select
                    className="select"
                    required
                    value={uploadForm.document_type}
                    onChange={(e) => setUploadForm({ ...uploadForm, document_type: e.target.value as any })}
                  >
                    {DOCUMENT_TYPE_OPTIONS.map(type => (
                      <option key={type} value={type}>{type.replace('_', ' ')}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">File</label>
                  <input
                    className="input"
                    type="file"
                    required
                    onChange={(e) => setUploadForm({ ...uploadForm, file: e.target.files?.[0] || null })}
                    accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="textarea"
                    value={uploadForm.description}
                    onChange={(e) => setUploadForm({ ...uploadForm, description: e.target.value })}
                    placeholder="Optional description or notes about this document"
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

      {toast && (
        <div className="toast">
          <div>{toast}</div>
          <button onClick={() => setToast(null)} style={{ marginLeft: '1rem', background: 'none', border: 'none', cursor: 'pointer' }}>×</button>
        </div>
      )}
    </>
  )
}

export default DocumentsPage