import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_driver, update_driver, delete_driver } from '../api-client'
import type { DriverResponse, DriverUpdateRequest } from '../types'
import { DRIVER_STATUS_OPTIONS } from '../types'

export default function DriverDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [driver, setDriver] = useState<DriverResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [editModalOpen, setEditModalOpen] = useState(false)
  const [form, setForm] = useState<DriverUpdateRequest>({})
  const [toast, setToast] = useState<string | null>(null)

  useEffect(() => {
    const loadDriver = async () => {
      if (!id) return
      try {
        setLoading(true)
        const data = await get_driver(id)
        setDriver(data)
      } catch (err) {
        setError((err as Error).message)
      } finally {
        setLoading(false)
      }
    }

    loadDriver()
  }, [id])

  const handleEdit = () => {
    if (!driver) return
    setForm({
      first_name: driver.first_name,
      last_name: driver.last_name,
      license_number: driver.license_number,
      license_class: driver.license_class || undefined,
      license_expiry: driver.license_expiry || undefined,
      phone: driver.phone,
      email: driver.email,
      hire_date: driver.hire_date || undefined,
      status: driver.status
    })
    setEditModalOpen(true)
  }

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!id) return
    try {
      const updated = await update_driver(id, form)
      setDriver(updated)
      setEditModalOpen(false)
      setToast('Driver updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleDelete = async () => {
    if (!id || !window.confirm('Are you sure you want to delete this driver?')) return
    try {
      await delete_driver(id)
      navigate('/drivers')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  if (loading) return <div className="loading">Loading driver...</div>
  if (error) return <div className="error">Error loading driver: {error}</div>
  if (!driver) return <div className="error">Driver not found</div>

  return (
    <div className="detail-page">
      <div className="detail-header">
        <h2>{driver.first_name} {driver.last_name}</h2>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate('/drivers')}>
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
              <div className="detail-field-label">License Number</div>
              <div className="detail-field-value">{driver.license_number}</div>
            </div>
            <div className="detail-field">
              <div className="detail-field-label">Status</div>
              <div className="detail-field-value">
                <span className={`pill pill-${driver.status}`}>{driver.status}</span>
              </div>
            </div>
            <div className="detail-field">
              <div className="detail-field-label">License Class</div>
              <div className="detail-field-value">{driver.license_class || 'N/A'}</div>
            </div>
            <div className="detail-field">
              <div className="detail-field-label">License Expiry</div>
              <div className="detail-field-value">
                {driver.license_expiry ? new Date(driver.license_expiry).toLocaleDateString() : 'N/A'}
              </div>
            </div>
            <div className="detail-field">
              <div className="detail-field-label">Phone</div>
              <div className="detail-field-value">{driver.phone}</div>
            </div>
            <div className="detail-field">
              <div className="detail-field-label">Email</div>
              <div className="detail-field-value">{driver.email}</div>
            </div>
            <div className="detail-field">
              <div className="detail-field-label">Hire Date</div>
              <div className="detail-field-value">
                {driver.hire_date ? new Date(driver.hire_date).toLocaleDateString() : 'N/A'}
              </div>
            </div>
            <div className="detail-field">
              <div className="detail-field-label">Created At</div>
              <div className="detail-field-value">{new Date(driver.created_at).toLocaleString()}</div>
            </div>
          </div>
        </div>
      </div>

      {editModalOpen && (
        <div className="modal-overlay" onClick={() => setEditModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Driver</h3>
              <button className="btn btn-secondary" onClick={() => setEditModalOpen(false)}>×</button>
            </div>
            <form onSubmit={handleUpdate}>
              <div className="modal-content">
                <div className="form-group">
                  <label className="form-label">First Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.first_name || ''}
                    onChange={e => setForm({ ...form, first_name: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.last_name || ''}
                    onChange={e => setForm({ ...form, last_name: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">License Number *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.license_number || ''}
                    onChange={e => setForm({ ...form, license_number: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">License Class</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.license_class || ''}
                    onChange={e => setForm({ ...form, license_class: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">License Expiry</label>
                  <input
                    type="date"
                    className="form-input"
                    value={form.license_expiry || ''}
                    onChange={e => setForm({ ...form, license_expiry: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone *</label>
                  <input
                    type="tel"
                    className="form-input"
                    value={form.phone || ''}
                    onChange={e => setForm({ ...form, phone: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Email *</label>
                  <input
                    type="email"
                    className="form-input"
                    value={form.email || ''}
                    onChange={e => setForm({ ...form, email: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Hire Date</label>
                  <input
                    type="date"
                    className="form-input"
                    value={form.hire_date || ''}
                    onChange={e => setForm({ ...form, hire_date: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-select"
                    value={form.status || ''}
                    onChange={e => setForm({ ...form, status: e.target.value as any })}
                  >
                    {DRIVER_STATUS_OPTIONS.map(status => (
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
                  Update Driver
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