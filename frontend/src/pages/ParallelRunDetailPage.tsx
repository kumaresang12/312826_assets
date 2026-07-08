import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_parallel_run, update_parallel_run, get_services } from '../api-client'
import type { ParallelRunResponse, UpdateParallelRunInput, ServiceResponse } from '../types'
import { PARALLEL_RUN_ENVIRONMENT_OPTIONS } from '../types'

export default function ParallelRunDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [parallelRun, setParallelRun] = useState<ParallelRunResponse | null>(null)
  const [services, setServices] = useState<ServiceResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editForm, setEditForm] = useState<UpdateParallelRunInput>({})
  const [saving, setSaving] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

  useEffect(() => {
    const loadData = async () => {
      if (!id) return
      try {
        setLoading(true)
        const [runData, servicesData] = await Promise.all([
          get_parallel_run(id),
          get_services({ page_size: 100 })
        ])
        setParallelRun(runData)
        setServices(servicesData.items)
        setEditForm(runData)
      } catch (err) {
        setError((err as Error).message)
      } finally {
        setLoading(false)
      }
    }
    loadData()
  }, [id])

  const getServiceName = (serviceId: string) => {
    const service = services.find(s => s.id === serviceId)
    return service?.name || 'Unknown'
  }

  const handleEdit = async () => {
    if (!parallelRun || !id) return
    try {
      setSaving(true)
      const updated = await update_parallel_run(id, editForm as any)
      setParallelRun(updated)
      setShowEditModal(false)
      setToast('Parallel run updated successfully')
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
    return <div className="loading">Loading parallel run details...</div>
  }

  if (error || !parallelRun) {
    return <div className="error">{error || 'Parallel run not found'}</div>
  }

  return (
    <div>
      {toast && (
        <div className={`toast ${toast.includes('successfully') ? 'success' : 'error'}`}>
          {toast}
        </div>
      )}

      <div className="page-header">
        <h1 className="page-title">Parallel Run Details</h1>
        <div className="controls">
          <button className="button" onClick={() => navigate(-1)}>
            ← Back
          </button>
          <button className="button primary" onClick={() => setShowEditModal(true)}>
            Edit Run
          </button>
        </div>
      </div>

      <div className="detail-grid">
        <div className="detail-field">
          <div className="detail-label">ID</div>
          <div className="detail-value">{parallelRun.id}</div>
        </div>
        <div className="detail-field">
          <div className="detail-label">Service</div>
          <div className="detail-value">{getServiceName(parallelRun.service_id)}</div>
        </div>
        <div className="detail-field">
          <div className="detail-label">Environment</div>
          <div className="detail-value">{parallelRun.environment}</div>
        </div>
        <div className="detail-field">
          <div className="detail-label">Status</div>
          <div className="detail-value">
            <span className={`pill ${parallelRun.status}`}>
              {parallelRun.status}
            </span>
          </div>
        </div>
        <div className="detail-field">
          <div className="detail-label">Data Volume</div>
          <div className="detail-value">{parallelRun.data_volume.toLocaleString()}</div>
        </div>
        <div className="detail-field">
          <div className="detail-label">Duration (hours)</div>
          <div className="detail-value">{parallelRun.duration_hours || 'N/A'}</div>
        </div>
        <div className="detail-field">
          <div className="detail-label">Data Consistency Score</div>
          <div className="detail-value">{parallelRun.data_consistency_score ? `${parallelRun.data_consistency_score}%` : 'N/A'}</div>
        </div>
        <div className="detail-field">
          <div className="detail-label">Started At</div>
          <div className="detail-value">{parallelRun.started_at ? new Date(parallelRun.started_at).toLocaleString() : 'Not started'}</div>
        </div>
        <div className="detail-field">
          <div className="detail-label">Completed At</div>
          <div className="detail-value">{parallelRun.completed_at ? new Date(parallelRun.completed_at).toLocaleString() : 'Not completed'}</div>
        </div>
        <div className="detail-field">
          <div className="detail-label">Created At</div>
          <div className="detail-value">{new Date(parallelRun.created_at).toLocaleString()}</div>
        </div>
        <div className="detail-field">
          <div className="detail-label">Updated At</div>
          <div className="detail-value">{new Date(parallelRun.updated_at).toLocaleString()}</div>
        </div>
        {parallelRun.configuration && (
          <div className="detail-field">
            <div className="detail-label">Configuration</div>
            <div className="detail-value">
              <pre>{JSON.stringify(parallelRun.configuration, null, 2)}</pre>
            </div>
          </div>
        )}
      </div>

      {showEditModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Edit Parallel Run</h3>
            </div>
            <div className="form-group">
              <label className="form-label">Service *</label>
              <select
                className="form-input"
                value={editForm.service_id || ''}
                onChange={(e) => setEditForm(prev => ({ ...prev, service_id: e.target.value }))}
              >
                <option value="">Select service</option>
                {services.map(service => (
                  <option key={service.id} value={service.id}>{service.name}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Environment *</label>
              <select
                className="form-input"
                value={editForm.environment || ''}
                onChange={(e) => setEditForm(prev => ({ ...prev, environment: e.target.value as any }))}
              >
                <option value="">Select environment</option>
                {PARALLEL_RUN_ENVIRONMENT_OPTIONS.map(env => (
                  <option key={env} value={env}>{env}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Data Volume *</label>
              <input
                type="number"
                min="1"
                className="form-input"
                value={editForm.data_volume || ''}
                onChange={(e) => setEditForm(prev => ({ ...prev, data_volume: Number(e.target.value) }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Duration (hours)</label>
              <input
                type="number"
                min="1"
                max="168"
                className="form-input"
                value={editForm.duration_hours || ''}
                onChange={(e) => setEditForm(prev => ({ ...prev, duration_hours: Number(e.target.value) || undefined }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Configuration (JSON)</label>
              <textarea
                className="form-textarea"
                value={JSON.stringify(editForm.configuration || {}, null, 2)}
                onChange={(e) => {
                  try {
                    const config = JSON.parse(e.target.value)
                    setEditForm(prev => ({ ...prev, configuration: config }))
                  } catch {
                    // Invalid JSON, ignore
                  }
                }}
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