import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_application, get_application_documents, upload_document, delete_document, update_application } from '../api-client'
import DataTable from '../components/DataTable'
import type { Column } from '../components/DataTable'
import type { ApplicationResponse, DocumentResponse, DocumentCreateRequest, ApplicationUpdateRequest } from '../types'
import { DOCUMENT_TYPE_OPTIONS, APPLICATION_STATUS_OPTIONS } from '../types'

export default function DocumentsPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [application, setApplication] = useState<ApplicationResponse | null>(null)
  const [documents, setDocuments] = useState<DocumentResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showUploadModal, setShowUploadModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [uploadForm, setUploadForm] = useState<Omit<DocumentCreateRequest, 'application_id' | 'file_data'>>({
    document_type: 'transcript',
    filename: '',
    description: ''
  })
  const [editForm, setEditForm] = useState<ApplicationUpdateRequest>({})
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  useEffect(() => {
    if (id) {
      loadApplicationData()
    }
  }, [id])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const loadApplicationData = async () => {
    if (!id) return
    
    try {
      setLoading(true)
      const [appData, docsData] = await Promise.all([
        get_application(id),
        get_application_documents(id)
      ])
      setApplication(appData)
      setDocuments(docsData)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!id || !selectedFile) return

    try {
      const fileData = await new Promise<string>((resolve) => {
        const reader = new FileReader()
        reader.onload = () => {
          const result = reader.result as string
          resolve(result.split(',')[1]) // Remove data:mime;base64, prefix
        }
        reader.readAsDataURL(selectedFile)
      })

      const docData: DocumentCreateRequest = {
        application_id: id,
        document_type: uploadForm.document_type,
        filename: selectedFile.name,
        file_data: fileData,
        description: uploadForm.description
      }

      const newDoc = await upload_document(docData)
      setDocuments(prev => [newDoc, ...prev])
      setShowUploadModal(false)
      setUploadForm({
        document_type: 'transcript',
        filename: '',
        description: ''
      })
      setSelectedFile(null)
      setToast('Document uploaded successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!application) return

    try {
      const updated = await update_application(application.id, editForm)
      setApplication(updated)
      setShowEditModal(false)
      setToast('Application updated successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const handleDeleteDocument = async (docId: string) => {
    if (!window.confirm('Are you sure you want to delete this document?')) return

    try {
      await delete_document(docId)
      setDocuments(prev => prev.filter(doc => doc.id !== docId))
      setToast('Document deleted')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const openEditModal = () => {
    if (!application) return
    setEditForm({
      first_name: application.first_name,
      last_name: application.last_name,
      phone: application.phone,
      address: application.address,
      gpa: application.gpa,
      sat_score: application.sat_score,
      act_score: application.act_score,
      essay: application.essay,
      status: application.status,
      admin_notes: application.admin_notes
    })
    setShowEditModal(true)
  }

  const documentColumns: Column<DocumentResponse>[] = [
    { key: 'filename', header: 'Filename' },
    {
      key: 'document_type',
      header: 'Type',
      render: (value) => String(value).replace('_', ' ').toUpperCase()
    },
    {
      key: 'status',
      header: 'Status',
      render: (_, row) => (
        <span className={`status-pill status-${row.status}`}>
          {row.status}
        </span>
      )
    },
    {
      key: 'file_size',
      header: 'Size',
      render: (value) => `${Math.round(Number(value) / 1024)} KB`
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
        <button className="icon-btn" onClick={() => handleDeleteDocument(row.id)}>
          🗑️
        </button>
      )
    }
  ]

  if (loading) return <div className="loading">Loading application...</div>
  if (error) return <div className="error">Error: {error}</div>
  if (!application) return <div className="error">Application not found</div>

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Application Details</h1>
        <div className="actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>
            ← Back to Applications
          </button>
          <button className="btn btn-primary" onClick={openEditModal}>
            Edit Application
          </button>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Application #{application.application_number}</h2>
          <span className={`status-pill status-${application.status}`}>
            {application.status}
          </span>
        </div>

        <div className="form-grid">
          <div className="form-group">
            <label className="form-label">Name</label>
            <div>{application.first_name} {application.last_name}</div>
          </div>
          <div className="form-group">
            <label className="form-label">Email</label>
            <div>{application.email}</div>
          </div>
          <div className="form-group">
            <label className="form-label">Phone</label>
            <div>{application.phone}</div>
          </div>
          <div className="form-group">
            <label className="form-label">Program</label>
            <div>{application.program}</div>
          </div>
          <div className="form-group">
            <label className="form-label">GPA</label>
            <div>{application.gpa}</div>
          </div>
          <div className="form-group">
            <label className="form-label">Admission Score</label>
            <div>{application.admission_score}</div>
          </div>
          <div className="form-group form-grid-full">
            <label className="form-label">Address</label>
            <div>{application.address}</div>
          </div>
          <div className="form-group form-grid-full">
            <label className="form-label">Essay</label>
            <div style={{ whiteSpace: 'pre-wrap' }}>{application.essay}</div>
          </div>
          {application.admin_notes && (
            <div className="form-group form-grid-full">
              <label className="form-label">Admin Notes</label>
              <div>{application.admin_notes}</div>
            </div>
          )}
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Documents</h2>
          <button className="btn btn-primary" onClick={() => setShowUploadModal(true)}>
            + Upload Document
          </button>
        </div>

        <DataTable
          data={documents}
          columns={documentColumns}
          emptyMessage="No documents uploaded"
        />
      </div>

      {showUploadModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Upload Document</h3>
              <button className="modal-close" onClick={() => setShowUploadModal(false)}>×</button>
            </div>
            <form onSubmit={handleUploadSubmit}>
              <div className="form-group">
                <label className="form-label">Document Type *</label>
                <select
                  className="form-select"
                  required
                  value={uploadForm.document_type}
                  onChange={(e) => setUploadForm(prev => ({ ...prev, document_type: e.target.value as any }))}
                >
                  {DOCUMENT_TYPE_OPTIONS.map(type => (
                    <option key={type} value={type}>{type.replace('_', ' ').toUpperCase()}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">File *</label>
                <input
                  type="file"
                  className="form-input"
                  required
                  onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-textarea"
                  value={uploadForm.description}
                  onChange={(e) => setUploadForm(prev => ({ ...prev, description: e.target.value }))}
                />
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowUploadModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Upload
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Edit Application</h3>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">First Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.first_name || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, first_name: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.last_name || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, last_name: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-select"
                    value={editForm.status || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, status: e.target.value as any }))}
                  >
                    {APPLICATION_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">GPA</label>
                  <input
                    type="number"
                    className="form-input"
                    step="0.01"
                    min="0"
                    max="4"
                    value={editForm.gpa || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, gpa: Number(e.target.value) || undefined }))}
                  />
                </div>
                <div className="form-group form-grid-full">
                  <label className="form-label">Admin Notes</label>
                  <textarea
                    className="form-textarea"
                    value={editForm.admin_notes || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, admin_notes: e.target.value }))}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update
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