import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_vehicle, update_vehicle, delete_vehicle } from '../api-client'
import type { VehicleResponse, VehicleUpdateRequest } from '../types'
import { VEHICLE_TYPE_OPTIONS, VEHICLE_STATUS_OPTIONS } from '../types'

export default function VehicleDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [vehicle, setVehicle] = useState<VehicleResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [editModalOpen, setEditModalOpen] = useState(false)
  const [form, setForm] = useState<VehicleUpdateRequest>({})
  const [toast, setToast] = useState<string | null>(null)

  useEffect(() => {
    const loadVehicle = async () => {
      if (!id) return
      try {
        setLoading(true)
        const data = await get_vehicle(id)
        setVehicle(data)
      } catch (err) {
        setError((err as Error).message)
      } finally {
        setLoading(false)
      }
    }

    loadVehicle()
  }, [id])

  const handleEdit = () => {
    if (!vehicle) return
    setForm({
      license_plate: vehicle.license_plate,
      vehicle_type: vehicle.vehicle_type,
      capacity: vehicle.capacity,
      make: vehicle.make,
      model: vehicle.model,
      year: vehicle.year,
      vin: vehicle.vin || undefined,
      accessibility_features: vehicle.accessibility_features,
      gps_enabled: vehicle.gps_enabled,
      status: vehicle.status
    })
    setEditModalOpen(true)
  }

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!id) return
    try {
      const updated = await update_vehicle(id, form)
      setVehicle(updated)
      setEditModalOpen(false)
      setToast('Vehicle updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleDelete = async () => {
    if (!id || !window.confirm('Are you sure you want to delete this vehicle?')) return
    try {
      await delete_vehicle(id)
      navigate('/vehicles')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  if (loading) return <div className="loading">Loading vehicle...</div>
  if (error) return <div className="error">Error loading vehicle: {error}</div>
  if (!vehicle) return <div className="error">Vehicle not found</div>

  return (
    <div className="detail-page">
      <div className="detail-header">
        <h2>{vehicle.license_plate}</h2>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate('/vehicles')}>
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
              <div className="detail-field-label">Vehicle Type</div>
              <div className="detail-field-value">{vehicle.vehicle_type}</div>
            </div>
            <div className="detail-field">
              <div className="detail-field-label">Status</div>
              <div className="detail-field-value">
                <span className={`pill pill-${vehicle.status}`}>{vehicle.status}</span>
              </div>
            </div>
            <div className="detail-field">
              <div className="detail-field-label">Make</div>
              <div className="detail-field-value">{vehicle.make}</div>
            </div>
            <div className="detail-field">
              <div className="detail-field-label">Model</div>
              <div className="detail-field-value">{vehicle.model}</div>
            </div>
            <div className="detail-field">
              <div className="detail-field-label">Year</div>
              <div className="detail-field-value">{vehicle.year}</div>
            </div>
            <div className="detail-field">
              <div className="detail-field-label">Capacity</div>
              <div className="detail-field-value">{vehicle.capacity} passengers</div>
            </div>
            <div className="detail-field">
              <div className="detail-field-label">VIN</div>
              <div className="detail-field-value">{vehicle.vin || 'N/A'}</div>
            </div>
            <div className="detail-field">
              <div className="detail-field-label">Accessibility Features</div>
              <div className="detail-field-value">
                {vehicle.accessibility_features ? 
                  <span className="accessibility-icon">♿ Yes</span> : 
                  'No'
                }
              </div>
            </div>
            <div className="detail-field">
              <div className="detail-field-label">GPS Enabled</div>
              <div className="detail-field-value">
                {vehicle.gps_enabled ? 
                  <span className="gps-icon">📡 Yes</span> : 
                  'No'
                }
              </div>
            </div>
            <div className="detail-field">
              <div className="detail-field-label">Created At</div>
              <div className="detail-field-value">{new Date(vehicle.created_at).toLocaleString()}</div>
            </div>
          </div>
        </div>
      </div>

      {editModalOpen && (
        <div className="modal-overlay" onClick={() => setEditModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Vehicle</h3>
              <button className="btn btn-secondary" onClick={() => setEditModalOpen(false)}>×</button>
            </div>
            <form onSubmit={handleUpdate}>
              <div className="modal-content">
                <div className="form-group">
                  <label className="form-label">License Plate *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.license_plate || ''}
                    onChange={e => setForm({ ...form, license_plate: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Vehicle Type *</label>
                  <select
                    className="form-select"
                    value={form.vehicle_type || ''}
                    onChange={e => setForm({ ...form, vehicle_type: e.target.value as any })}
                    required
                  >
                    <option value="">Select type</option>
                    {VEHICLE_TYPE_OPTIONS.map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Capacity *</label>
                  <input
                    type="number"
                    min="1"
                    max="100"
                    className="form-input"
                    value={form.capacity || ''}
                    onChange={e => setForm({ ...form, capacity: Number(e.target.value) })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Make *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.make || ''}
                    onChange={e => setForm({ ...form, make: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Model *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.model || ''}
                    onChange={e => setForm({ ...form, model: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Year *</label>
                  <input
                    type="number"
                    min="1990"
                    max="2030"
                    className="form-input"
                    value={form.year || ''}
                    onChange={e => setForm({ ...form, year: Number(e.target.value) })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">VIN</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.vin || ''}
                    onChange={e => setForm({ ...form, vin: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-checkbox-label">
                    <input
                      type="checkbox"
                      className="form-checkbox"
                      checked={form.accessibility_features || false}
                      onChange={e => setForm({ ...form, accessibility_features: e.target.checked })}
                    />
                    Accessibility Features
                  </label>
                </div>
                <div className="form-group">
                  <label className="form-checkbox-label">
                    <input
                      type="checkbox"
                      className="form-checkbox"
                      checked={form.gps_enabled || false}
                      onChange={e => setForm({ ...form, gps_enabled: e.target.checked })}
                    />
                    GPS Enabled
                  </label>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-select"
                    value={form.status || ''}
                    onChange={e => setForm({ ...form, status: e.target.value as any })}
                  >
                    {VEHICLE_STATUS_OPTIONS.map(status => (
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
                  Update Vehicle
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