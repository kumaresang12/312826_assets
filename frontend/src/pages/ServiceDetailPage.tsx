import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_service, update_service } from '../api-client'
import type { ServiceResponse, UpdateServiceInput } from '../types'
import { SERVICE_STATUS_OPTIONS } from '../types'

export default function ServiceDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [service, setService] = useState<ServiceResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editForm, setEditForm] = useState<UpdateServiceInput>({})
  const [saving, setSaving] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

  useEffect(() => {
    const loadService = async () => {
      if (!id) return
      try {
        setLoading(true)
        const data = await get_service(id)
        setService(data)
        setEditForm(data)
      } catch (err) {
        setError((err as Error).message)
      } finally {
        setLoading(false)
      }
    }
    loadService()
  }, [id])

  const handleEdit = async () => {
    if (!service || !id) return
    try {
      setSaving(true)
      const updated = await update_service(id, editForm as any)
      setService(updated)
      setShowEditModal(false)
      setToast('Service updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setSaving(false)
    }
  }

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  if (loading) {
    return <div className="loading">Loading service details...</div>
  }

  if (error || !service) {
    return <div className="error">{error || 'Service not found'}</div>
  }

  return (
    <div>
      {toast && (
        <div className={`toast ${toast.includes('successfully') ? 'success' : 'error'}`}>
          {toast}
        </div>
      )}

      <div className="page-header">
        <h1 className="page-title">{service.name}</h1>
        <div className="controls">
          <button className="button" onClick={() => navigate(-1)}>
            ← Back
          </button>
          <button className="button primary" onClick={() => setShowEditModal(true)}>
            Edit Service
          </button>
        </div>
      </div>

      <div className="detail-grid">
        <div className="detail-field">
          <div className="detail-label">ID</div>
          <div className="detail-value">{service.id}</div>
        </div>
        <div className="detail-field">
          <div className="detail-label">Name</div>
          <div className="detail-value">{service.name}</div>
        </div>
        <div className="detail-field">
          <div className="detail-label">Team</div>
          <div className="detail-value">{service.team}</div>
        </div>
        <div className="detail-field">
          <div className="detail-label">Status</div>
          <div className="detail-value">
            <span className={`pill ${service.status}`}>
              {service.status.replace('_', ' ')}
            </span>
          </div>
        </div>
        <div className="detail-field">
          <div className="detail-label">Java Repository</div>
          <div className="detail-value">
            <a href={service.java_repo_url} target="_blank" rel="noopener noreferrer">
              {service.java_repo_url}
            </a>
          </div>
        </div>
        <div className="detail-field">
          <div className="detail-label">Go Repository</div>
          <div className="detail-value">
            <a href={service.go_repo_url} target="_blank" rel="noopener noreferrer">
              {service.go_repo_url}
            </a>
          </div>
        </div>
        <div className="detail-field">
          <div className="detail-label">Test Coverage</div>
          <div className="detail-value">{service.test_coverage ? `${service.test_coverage}%` : 'N/A'}</div>
        </div>
        <div className="detail-field">
          <div className="detail-label">Performance Improvement</div>
          <div className="detail-value">{service.performance_improvement ? `${service.performance_improvement}%` : 'N/A'}</div>
        </div>
        <div className="detail-field">
          <div className="detail-label">Created At</div>
          <div className="detail-value">{new Date(service.created_at).toLocaleString()}</div>
        </div>
        <div className="detail-field">
          <div className="detail-label">Updated At</div>
          <div className="detail-value">{new Date(service.updated_at).toLocaleString()}</div>
        </div>
        {service.description && (
          <div className="detail-field">
            <div className="detail-label">Description</div>
            <div className="detail-value">{service.description}</div>
          </div>
        )}
      </div>

      {showEditModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Edit Service</h3>
            </div>
            <div className="form-group">
              <label className="form-label">Name *</label>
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
              <label className="form-label">Team *</label>
              <input
                type="text"
                className="form-input"
                value={editForm.team || ''}
                onChange={(e) => setEditForm(prev => ({ ...prev, team: e.target.value }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Status</label>
              <select
                className="form-input"
                value={editForm.status || ''}
                onChange={(e) => setEditForm(prev => ({ ...prev, status: e.target.value as any }))}
              >
                <option value="">Select status</option>
                {SERVICE_STATUS_OPTIONS.map(status => (
                  <option key={status} value={status}>{status.replace('_', ' ')}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Java Repository URL *</label>
              <input
                type="url"
                className="form-input"
                value={editForm.java_repo_url || ''}
                onChange={(e) => setEditForm(prev => ({ ...prev, java_repo_url: e.target.value }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Go Repository URL *</label>
              <input
                type="url"
                className="form-input"
                value={editForm.go_repo_url || ''}
                onChange={(e) => setEditForm(prev => ({ ...prev, go_repo_url: e.target.value }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Test Coverage (%)</label>
              <input
                type="number"
                min="0"
                max="100"
                className="form-input"
                value={editForm.test_coverage || ''}
                onChange={(e) => setEditForm(prev => ({ ...prev, test_coverage: Number(e.target.value) }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Performance Improvement (%)</label>
              <input
                type="number"
                className="form-input"
                value={editForm.performance_improvement || ''}
                onChange={(e) => setEditForm(prev => ({ ...prev, performance_improvement: Number(e.target.value) }))}
              />
            </div>
            <div className="form-actions">
              <button className="button" onClick={() => setShowEditModal(false)}>
                Cancel
              </button>
              <button className="button primary" onClick={handleEdit} disabled={saving}>
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}