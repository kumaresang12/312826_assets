import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import DataTable, { Column } from '../components/DataTable'
import { get_document, update_document, get_entities, update_entity } from '../api-client'
import type { DocumentResponse, DocumentUpdateRequest, EntityResponse, EntityUpdateRequest } from '../types'
import { REGULATORY_DOMAIN_OPTIONS, VALIDATION_STATUS_OPTIONS } from '../types'

function DocumentDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [document, setDocument] = useState<DocumentResponse | null>(null)
  const [entities, setEntities] = useState<EntityResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [showEditModal, setShowEditModal] = useState(false)
  const [showEntityModal, setShowEntityModal] = useState(false)
  const [editingEntity, setEditingEntity] = useState<EntityResponse | null>(null)

  useEffect(() => {
    const loadData = async () => {
      if (!id) return
      try {
        setLoading(true)
        const [docResponse, entitiesResponse] = await Promise.all([
          get_document(id),
          get_entities({ document_id: id })
        ])
        setDocument(docResponse)
        setEntities(entitiesResponse.items)
        setError(null)
      } catch (err) {
        setError((err as Error).message)
      } finally {
        setLoading(false)
      }
    }
    loadData()
  }, [id])

  const handleUpdateDocument = async (data: DocumentUpdateRequest) => {
    if (!document) return
    try {
      const updated = await update_document(document.id, data)
      setDocument(updated)
      setToast('Document updated successfully')
      setShowEditModal(false)
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleUpdateEntity = async (entityId: string, data: EntityUpdateRequest) => {
    try {
      const updated = await update_entity(entityId, data)
      setEntities(entities => entities.map(e => e.id === entityId ? updated : e))
      setToast('Entity updated successfully')
      setShowEntityModal(false)
      setEditingEntity(null)
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const getStatusClass = (status: string) => {
    switch (status) {
      case 'pending': return 'status-pending'
      case 'approved': return 'status-approved'
      case 'rejected': return 'status-rejected'
      case 'under_review': return 'status-under-review'
      default: return 'status-pending'
    }
  }

  const getConfidenceClass = (score: number) => {
    if (score >= 0.85) return 'confidence-high'
    if (score >= 0.7) return 'confidence-medium'
    return 'confidence-low'
  }

  const entityColumns: Column<EntityResponse>[] = [
    { key: 'entity_value', header: 'Value' },
    { key: 'entity_type', header: 'Type' },
    { 
      key: 'confidence_score', 
      header: 'Confidence',
      render: (value) => (
        <div className="confidence-bar">
          <div 
            className={`confidence-fill ${getConfidenceClass(Number(value))}`}
            style={{ width: `${Number(value) * 100}%` }}
          />
        </div>
      )
    },
    { 
      key: 'validation_status', 
      header: 'Status',
      render: (value) => (
        <span className={`status-pill ${getStatusClass(String(value))}`}>
          {String(value)}
        </span>
      )
    },
    { key: 'page_number', header: 'Page' },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="table-actions">
          <button className="btn btn-sm" onClick={() => navigate(`/entities/${row.id}`)}>
            View
          </button>
          <button className="btn btn-sm" onClick={() => { setEditingEntity(row); setShowEntityModal(true) }}>
            Edit
          </button>
        </div>
      )
    }
  ]

  if (loading) return <div className="loading">Loading...</div>
  if (error) return <div className="error">{error}</div>
  if (!document) return <div className="error">Document not found</div>

  return (
    <div>
      <div className="card-header">
        <h1 className="card-title">{document.title}</h1>
        <div>
          <button className="btn" onClick={() => navigate(-1)}>
            Back to Documents
          </button>
          <button className="btn btn-primary" onClick={() => setShowEditModal(true)}>
            Edit Document
          </button>
        </div>
      </div>

      <div className="card">
        <div className="detail-grid">
          <div className="detail-field">
            <div className="detail-label">Description</div>
            <div className="detail-value">{document.description || 'No description'}</div>
          </div>
          <div className="detail-field">
            <div className="detail-label">Document Type</div>
            <div className="detail-value">{document.document_type.toUpperCase()}</div>
          </div>
          <div className="detail-field">
            <div className="detail-label">Regulatory Domain</div>
            <div className="detail-value">{document.regulatory_domain.replace(/_/g, ' ')}</div>
          </div>
          <div className="detail-field">
            <div className="detail-label">Status</div>
            <div className="detail-value">
              <span className={`status-pill ${getStatusClass(document.status)}`}>
                {document.status}
              </span>
            </div>
          </div>
          <div className="detail-field">
            <div className="detail-label">File Size</div>
            <div className="detail-value">{(document.file_size / 1024).toFixed(1)} KB</div>
          </div>
          <div className="detail-field">
            <div className="detail-label">Page Count</div>
            <div className="detail-value">{document.page_count}</div>
          </div>
          <div className="detail-field">
            <div className="detail-label">Entities Count</div>
            <div className="detail-value">{document.entities_count}</div>
          </div>
          <div className="detail-field">
            <div className="detail-label">Created</div>
            <div className="detail-value">{new Date(document.created_at).toLocaleString()}</div>
          </div>
        </div>
      </div>

      <div className="card">
        <h2 className="card-title">Extracted Entities</h2>
        <DataTable 
          data={entities} 
          columns={entityColumns}
          emptyMessage="No entities extracted from this document."
        />
      </div>

      {showEditModal && (
        <EditDocumentModal 
          document={document}
          onSubmit={handleUpdateDocument}
          onClose={() => setShowEditModal(false)}
        />
      )}

      {showEntityModal && editingEntity && (
        <EditEntityModal 
          entity={editingEntity}
          onSubmit={(data) => handleUpdateEntity(editingEntity.id, data)}
          onClose={() => { setShowEntityModal(false); setEditingEntity(null) }}
        />
      )}

      {toast && (
        <div className="toast">
          {toast}
          <button className="modal-close" onClick={() => setToast(null)}>×</button>
        </div>
      )}
    </div>
  )
}

function EditDocumentModal({ document, onSubmit, onClose }: { document: DocumentResponse; onSubmit: (data: DocumentUpdateRequest) => void; onClose: () => void }) {
  const [formData, setFormData] = useState<DocumentUpdateRequest>({
    title: document.title,
    description: document.description,
    regulatory_domain: document.regulatory_domain,
    tags: document.tags
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onSubmit(formData)
  }

  return (
    <div className="modal">
      <div className="modal-content">
        <div className="modal-header">
          <h3 className="modal-title">Edit Document</h3>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="form-group">
              <label className="form-label">Title</label>
              <input 
                className="form-input"
                value={formData.title || ''}
                onChange={(e) => setFormData({...formData, title: e.target.value})}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea 
                className="form-textarea"
                value={formData.description || ''}
                onChange={(e) => setFormData({...formData, description: e.target.value})}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Regulatory Domain</label>
              <select 
                className="form-select"
                value={formData.regulatory_domain || ''}
                onChange={(e) => setFormData({...formData, regulatory_domain: e.target.value as any})}
              >
                {REGULATORY_DOMAIN_OPTIONS.map(domain => (
                  <option key={domain} value={domain}>{domain.replace(/_/g, ' ')}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary">Update</button>
          </div>
        </form>
      </div>
    </div>
  )
}

function EditEntityModal({ entity, onSubmit, onClose }: { entity: EntityResponse; onSubmit: (data: EntityUpdateRequest) => void; onClose: () => void }) {
  const [formData, setFormData] = useState<EntityUpdateRequest>({
    entity_value: entity.entity_value,
    validation_status: entity.validation_status,
    validation_notes: entity.validation_notes
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onSubmit(formData)
  }

  return (
    <div className="modal">
      <div className="modal-content">
        <div className="modal-header">
          <h3 className="modal-title">Edit Entity</h3>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="form-group">
              <label className="form-label">Entity Value</label>
              <input 
                className="form-input"
                value={formData.entity_value || ''}
                onChange={(e) => setFormData({...formData, entity_value: e.target.value})}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Validation Status</label>
              <select 
                className="form-select"
                value={formData.validation_status || ''}
                onChange={(e) => setFormData({...formData, validation_status: e.target.value as any})}
              >
                {VALIDATION_STATUS_OPTIONS.map(status => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Validation Notes</label>
              <textarea 
                className="form-textarea"
                value={formData.validation_notes || ''}
                onChange={(e) => setFormData({...formData, validation_notes: e.target.value})}
              />
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary">Update</button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default DocumentDetailPage