import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_entity, update_entity } from '../api-client'
import type { EntityResponse, EntityUpdateRequest } from '../types'
import { VALIDATION_STATUS_OPTIONS } from '../types'

function EntityDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [entity, setEntity] = useState<EntityResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [showEditModal, setShowEditModal] = useState(false)

  useEffect(() => {
    const loadEntity = async () => {
      if (!id) return
      try {
        setLoading(true)
        const response = await get_entity(id)
        setEntity(response)
        setError(null)
      } catch (err) {
        setError((err as Error).message)
      } finally {
        setLoading(false)
      }
    }
    loadEntity()
  }, [id])

  const handleUpdate = async (data: EntityUpdateRequest) => {
    if (!entity) return
    try {
      const updated = await update_entity(entity.id, data)
      setEntity(updated)
      setToast('Entity updated successfully')
      setShowEditModal(false)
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

  if (loading) return <div className="loading">Loading...</div>
  if (error) return <div className="error">{error}</div>
  if (!entity) return <div className="error">Entity not found</div>

  return (
    <div>
      <div className="card-header">
        <h1 className="card-title">Entity: {entity.entity_value}</h1>
        <div>
          <button className="btn" onClick={() => navigate(-1)}>
            Back to Entities
          </button>
          <button className="btn btn-primary" onClick={() => setShowEditModal(true)}>
            Edit Entity
          </button>
        </div>
      </div>

      <div className="card">
        <div className="detail-grid">
          <div className="detail-field">
            <div className="detail-label">Entity Value</div>
            <div className="detail-value">{entity.entity_value}</div>
          </div>
          <div className="detail-field">
            <div className="detail-label">Entity Type</div>
            <div className="detail-value">{entity.entity_type}</div>
          </div>
          <div className="detail-field">
            <div className="detail-label">Confidence Score</div>
            <div className="detail-value">
              <div className="confidence-bar" style={{ marginBottom: '8px' }}>
                <div 
                  className={`confidence-fill ${getConfidenceClass(entity.confidence_score)}`}
                  style={{ width: `${entity.confidence_score * 100}%` }}
                />
              </div>
              {(entity.confidence_score * 100).toFixed(1)}%
            </div>
          </div>
          <div className="detail-field">
            <div className="detail-label">Validation Status</div>
            <div className="detail-value">
              <span className={`status-pill ${getStatusClass(entity.validation_status)}`}>
                {entity.validation_status}
              </span>
            </div>
          </div>
          <div className="detail-field">
            <div className="detail-label">Page Number</div>
            <div className="detail-value">{entity.page_number}</div>
          </div>
          <div className="detail-field">
            <div className="detail-label">Position</div>
            <div className="detail-value">{entity.start_position} - {entity.end_position}</div>
          </div>
          <div className="detail-field">
            <div className="detail-label">Regulatory Domain</div>
            <div className="detail-value">{entity.regulatory_domain.replace(/_/g, ' ')}</div>
          </div>
          <div className="detail-field">
            <div className="detail-label">Created</div>
            <div className="detail-value">{new Date(entity.created_at).toLocaleString()}</div>
          </div>
          <div className="detail-field">
            <div className="detail-label">Updated</div>
            <div className="detail-value">{new Date(entity.updated_at).toLocaleString()}</div>
          </div>
        </div>

        {entity.context_text && (
          <div style={{ marginTop: '24px' }}>
            <div className="detail-label">Context</div>
            <div className="detail-value" style={{ 
              backgroundColor: 'var(--background-color)', 
              padding: 'var(--spacing-md)', 
              borderRadius: 'var(--radius)',
              fontStyle: 'italic'
            }}>
              {entity.context_text}
            </div>
          </div>
        )}

        {entity.validation_notes && (
          <div style={{ marginTop: '24px' }}>
            <div className="detail-label">Validation Notes</div>
            <div className="detail-value">{entity.validation_notes}</div>
          </div>
        )}
      </div>

      {showEditModal && (
        <EditEntityModal 
          entity={entity}
          onSubmit={handleUpdate}
          onClose={() => setShowEditModal(false)}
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

export default EntityDetailPage