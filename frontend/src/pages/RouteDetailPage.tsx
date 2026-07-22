import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_route, update_route, delete_route } from '../api-client'
import type { RouteResponse, RouteUpdateRequest } from '../types'
import { ROUTE_TYPE_OPTIONS, ROUTE_STATUS_OPTIONS } from '../types'

export default function RouteDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [route, setRoute] = useState<RouteResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [editModalOpen, setEditModalOpen] = useState(false)
  const [form, setForm] = useState<RouteUpdateRequest>({})
  const [toast, setToast] = useState<string | null>(null)

  useEffect(() => {
    const loadRoute = async () => {
      if (!id) return
      try {
        setLoading(true)
        const data = await get_route(id)
        setRoute(data)
      } catch (err) {
        setError((err as Error).message)
      } finally {
        setLoading(false)
      }
    }

    loadRoute()
  }, [id])

  const handleEdit = () => {
    if (!route) return
    setForm({
      name: route.name,
      route_type: route.route_type,
      origin: route.origin,
      destination: route.destination,
      description: route.description || undefined,
      distance_km: route.distance_km || undefined,
      estimated_duration_minutes: route.estimated_duration_minutes || undefined,
      status: route.status
    })
    setEditModalOpen(true)
  }

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!id) return
    try {
      const updated = await update_route(id, form)
      setRoute(updated)
      setEditModalOpen(false)
      setToast('Route updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleDelete = async () => {
    if (!id || !window.confirm('Are you sure you want to delete this route?')) return
    try {
      await delete_route(id)
      navigate('/routes')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  if (loading) return <div className="loading">Loading route...</div>
  if (error) return <div className="error">Error loading route: {error}</div>
  if (!route) return <div className="error">Route not found</div>

  return (
    <div className="detail-page">
      <div className="detail-header">
        <h2>{route.name}</h2>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate('/routes')}>
            Back
          </button>
          <button className="btn btn-primary" onClick={handleEdit}>
            Edit
          </button>
          <button className="btn btn-danger" onClick={handleDelete}>
            Delete
          </button>
        </div>
      </div>

      <div className="card">
        <div className="card-content">
          <div className="detail-grid">
            <div className="detail-field">
              <div className="detail-field-label">Route Type</div>
              <div className="detail-field-value">{route.route_type}</div>
            </div>
            <div className="detail-field">
              <div className="detail-field-label">Status</div>
              <div className="detail-field-value">
                <span className={`pill pill-${route.status}`}>{route.status}</span>
              </div>
            </div>
            <div className="detail-field">
              <div className="detail-field-label">Origin</div>
              <div className="detail-field-value">{route.origin}</div>
            </div>
            <div className="detail-field">
              <div className="detail-field-label">Destination</div>
              <div className="detail-field-value">{route.destination}</div>
            </div>
            <div className="detail-field">
              <div className="detail-field-label">Distance (km)</div>
              <div className="detail-field-value">{route.distance_km || 'N/A'}</div>
            </div>
            <div className="detail-field">
              <div className="detail-field-label">Estimated Duration (minutes)</div>
              <div className="detail-field-value">{route.estimated_duration_minutes || 'N/A'}</div>
            </div>
            <div className="detail-field">
              <div className="detail-field-label">Description</div>
              <div className="detail-field-value">{route.description || 'N/A'}</div>
            </div>
            <div className="detail-field">
              <div className="detail-field-label">Created At</div>
              <div className="detail-field-value">{new Date(route.created_at).toLocaleString()}</div>
            </div>
          </div>
        </div>
      </div>

      {editModalOpen && (
        <div className="modal-overlay" onClick={() => setEditModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Route</h3>
              <button className="btn btn-secondary" onClick={() => setEditModalOpen(false)}>×</button>
            </div>
            <form onSubmit={handleUpdate}>
              <div className="modal-content">
                <div className="form-group">
                  <label className="form-label">Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.name || ''}
                    onChange={e => setForm({ ...form, name: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Route Type *</label>
                  <select
                    className="form-select"
                    value={form.route_type || ''}
                    onChange={e => setForm({ ...form, route_type: e.target.value as any })}
                    required
                  >
                    <option value="">Select type</option>
                    {ROUTE_TYPE_OPTIONS.map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Origin *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.origin || ''}
                    onChange={e => setForm({ ...form, origin: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Destination *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.destination || ''}
                    onChange={e => setForm({ ...form, destination: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-textarea"
                    value={form.description || ''}
                    onChange={e => setForm({ ...form, description: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Distance (km)</label>
                  <input
                    type="number"
                    step="0.1"
                    className="form-input"
                    value={form.distance_km || ''}
                    onChange={e => setForm({ ...form, distance_km: e.target.value ? Number(e.target.value) : undefined })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Estimated Duration (minutes)</label>
                  <input
                    type="number"
                    className="form-input"
                    value={form.estimated_duration_minutes || ''}
                    onChange={e => setForm({ ...form, estimated_duration_minutes: e.target.value ? Number(e.target.value) : undefined })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-select"
                    value={form.status || ''}
                    onChange={e => setForm({ ...form, status: e.target.value as any })}
                  >
                    {ROUTE_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setEditModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update Route
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('successfully') ? 'success' : 'error'}`}>
          {toast}
          <button onClick={() => setToast(null)} style={{ marginLeft: '1rem', background: 'none', border: 'none' }}>×</button>
        </div>
      )}
    </div>
  )
}