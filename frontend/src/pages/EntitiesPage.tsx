import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import DataTable, { Column } from '../components/DataTable'
import { get_entities, get_documents, update_entity, bulk_validate_entities } from '../api-client'
import type { EntityResponse, EntityUpdateRequest, EntityListParams, DocumentResponse } from '../types'
import { VALIDATION_STATUS_OPTIONS } from '../types'

function EntitiesPage() {
  const navigate = useNavigate()
  const [entities, setEntities] = useState<EntityResponse[]>([])
  const [documents, setDocuments] = useState<DocumentResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [filters, setFilters] = useState<EntityListParams>({})
  const [selectedEntities, setSelectedEntities] = useState<string[]>([])
  const [showEditModal, setShowEditModal] = useState(false)
  const [editingEntity, setEditingEntity] = useState<EntityResponse | null>(null)
  const [bulkProcessing, setBulkProcessing] = useState(false)

  const loadEntities = async (params: EntityListParams = {}) => {
    try {
      setLoading(true)
      const response = await get_entities(params)
      setEntities(response.items)
      setError(null)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadDocuments = async () => {
    try {
      const response = await get_documents()
      setDocuments(response.items)
    } catch (err) {
      console.error('Failed to load documents:', err)
    }
  }

  useEffect(() => {
    loadEntities(filters)
  }, [filters])

  useEffect(() => {
    loadDocuments()
  }, [])

  const handleUpdate = async (id: string, data: EntityUpdateRequest) => {
    try {
      const updated = await update_entity(id, data)
      setEntities(entities => entities.map(e => e.id === id ? updated : e))
      setToast('Entity updated successfully')
      setShowEditModal(false)
      setEditingEntity(null)
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleBulkValidate = async (status: 'approved' | 'rejected' | 'under_review') => {
    if (selectedEntities.length === 0) {
      setToast('Please select entities to validate')
      return
    }
    setBulkProcessing(true)
    try {
      await bulk_validate_entities({
        entity_ids: selectedEntities,
        validation_status: status
      })
      setToast(`${selectedEntities.length} entities ${status}`)
      setSelectedEntities([])
      loadEntities(filters)
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setBulkProcessing(false)
    }
  }

  const handleSelectEntity = (entityId: string, checked: boolean) => {
    if (checked) {
      setSelectedEntities(prev => [...prev, entityId])
    } else {
      setSelectedEntities(prev => prev.filter(id => id !== entityId))
    }
  }

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedEntities(entities.map(e => e.id))
    } else {
      setSelectedEntities([])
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

  const getDocumentTitle = (documentId: string) => {
    const doc = documents.find(d => d.id === documentId)
    return doc?.title || 'Unknown Document'
  }

  const columns: Column<EntityResponse>[] = [
    {
      key: 'id',
      header: (
        <input 
          type="checkbox" 
          checked={selectedEntities.length === entities.length && entities.length > 0}
          onChange={(e) => handleSelectAll(e.target.checked)}
        />
      ) as any,
      render: (_, row) => (
        <input 
          type="checkbox"
          checked={selectedEntities.includes(row.id)}
          onChange={(e) => handleSelectEntity(row.id, e.target.checked)}
        />
      )
    },
    { key: 'entity_value', header: 'Value' },
    { key: 'entity_type', header: 'Type' },
    { 
      key: 'confidence_score', 
      header: 'Confidence',
      render: (value) => (
        <div>
          <div className="confidence-bar">
            <div 
              className={`confidence-fill ${getConfidenceClass(Number(value))}`}
              style={{ width: `${Number(value) * 100}%` }}
            />
          </div>
          <small>{(Number(value) * 100).toFixed(1)}%</small>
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
    { 
      key: 'document_id', 
      header: 'Document',
      render: (value) => getDocumentTitle(String(value))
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
          <button className="btn btn-sm" onClick={() => { setEditingEntity(row); setShowEditModal(true) }}>
            Edit
          </button>
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="card-header">
        <h1 className="card-title">Entities</h1>
        <div>
          {selectedEntities.length > 0 && (
            <>
              <button 
                className="btn btn-success" 
                onClick={() => handleBulkValidate('approved')}
                disabled={bulkProcessing}
              >
                Bulk Approve ({selectedEntities.length})
              </button>
              <button 
                className="btn btn-error" 
                onClick={() => handleBulkValidate('rejected')}
                disabled={bulkProcessing}
              >
                Bulk Reject ({selectedEntities.length})
              </button>
            </>
          )}
        </div>
      </div>

      {error && <div className="error">{error}</div>}

      <div className="filters">
        <div className="form-group">
          <label className="form-label">Search</label>
          <input 
            className="form-input"
            type="text"
            value={filters.search || ''}
            onChange={(e) => setFilters({...filters, search: e.target.value})}
            placeholder="Search entities..."
          />
        </div>
        <div className="form-group">
          <label className="form-label">Entity Type</label>
          <input 
            className="form-input"
            type="text"
            value={filters.entity_type || ''}
            onChange={(e) => setFilters({...filters, entity_type: e.target.value})}
            placeholder="Filter by type..."
          />
        </div>
        <div className="form-group">
          <label className="form-label">Min Confidence</label>
          <input 
            className="form-input"
            type="number"
            min="0"
            max="1"
            step="0.1"
            value={filters.confidence_min || ''}
            onChange={(e) => setFilters({...filters, confidence_min: Number(e.target.value)})}
          />
        </div>
        <div className="form-group">
          <label className="form-label">Validation Status</label>
          <select 
            className="form-select"
            value={filters.validation_status || ''}
            onChange={(e) => setFilters({...filters, validation_status: e.target.value as any})}
          >
            <option value="">All Statuses</option>
            {VALIDATION_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Document</label>
          <select 
            className="form-select"
            value={filters.document_id || ''}
            onChange={(e) => setFilters({...filters, document_id: e.target.value})}
          >
            <option value="">All Documents</option>
            {documents.map(doc => (
              <option key={doc.id} value={doc.id}>{doc.title}</option>
            ))}
          </select>
        </div>
      </div>

      <DataTable 
        data={entities} 
        columns={columns}
        loading={loading}
        emptyMessage="No entities found."
      />

      {showEditModal && editingEntity && (
        <EditEntityModal 
          entity={editingEntity}
          onSubmit={(data) => handleUpdate(editingEntity.id, data)}
          onClose={() => { setShowEditModal(false); setEditingEntity(null) }}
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

export default EntitiesPage