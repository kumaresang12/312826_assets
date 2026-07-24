import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_patient, update_patient } from '../api-client'
import type { PatientResponse, PatientRequest } from '../types'
import { SPECIES_OPTIONS, GENDER_OPTIONS, PATIENT_STATUS_OPTIONS } from '../types'

export default function PatientDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [patient, setPatient] = useState<PatientResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [showEditModal, setShowEditModal] = useState(false)
  const [form, setForm] = useState<PatientRequest>({
    name: '',
    species: 'cat',
    breed: '',
    date_of_birth: '',
    owner_name: '',
    owner_phone: '',
    status: 'active'
  })

  const loadPatient = async () => {
    if (!id) return
    try {
      setError(null)
      const data = await get_patient(id)
      setPatient(data)
      setForm(data)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadPatient()
  }, [id])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!patient) return
    try {
      const updated = await update_patient(patient.id, form)
      setPatient(updated)
      setShowEditModal(false)
      setToast('Patient updated successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  if (loading) return <div className="loading">Loading patient details...</div>
  if (error) return <div className="error">{error}</div>
  if (!patient) return <div className="error">Patient not found</div>

  return (
    <div>
      <div className="actions-bar">
        <div className="actions-left">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>
            ← Back
          </button>
          <h1 className="page-title">{patient.name}</h1>
        </div>
        <div className="actions-right">
          <button className="btn btn-primary" onClick={() => setShowEditModal(true)}>
            Edit Patient
          </button>
        </div>
      </div>

      <div className="detail-grid">
        <div className="detail-section">
          <h3 className="detail-section-title">Basic Information</h3>
          <div className="detail-field">
            <span className="detail-label">Name</span>
            <span className="detail-value">{patient.name}</span>
          </div>
          <div className="detail-field">
            <span className="detail-label">Species</span>
            <span className="detail-value">
              <span className={`status-pill species-${patient.species}`}>{patient.species}</span>
            </span>
          </div>
          <div className="detail-field">
            <span className="detail-label">Breed</span>
            <span className="detail-value">{patient.breed}</span>
          </div>
          <div className="detail-field">
            <span className="detail-label">Date of Birth</span>
            <span className="detail-value">{patient.date_of_birth}</span>
          </div>
          <div className="detail-field">
            <span className="detail-label">Gender</span>
            <span className="detail-value">{patient.gender || 'Not specified'}</span>
          </div>
          <div className="detail-field">
            <span className="detail-label">Color</span>
            <span className="detail-value">{patient.color || 'Not specified'}</span>
          </div>
          <div className="detail-field">
            <span className="detail-label">Weight</span>
            <span className="detail-value">{patient.weight ? `${patient.weight} kg` : 'Not recorded'}</span>
          </div>
          <div className="detail-field">
            <span className="detail-label">Microchip ID</span>
            <span className="detail-value">{patient.microchip_id || 'Not chipped'}</span>
          </div>
          <div className="detail-field">
            <span className="detail-label">Status</span>
            <span className="detail-value">
              <span className={`status-pill status-${patient.status}`}>{patient.status}</span>
            </span>
          </div>
        </div>

        <div className="detail-section">
          <h3 className="detail-section-title">Owner Information</h3>
          <div className="detail-field">
            <span className="detail-label">Owner Name</span>
            <span className="detail-value">{patient.owner_name}</span>
          </div>
          <div className="detail-field">
            <span className="detail-label">Phone</span>
            <span className="detail-value">{patient.owner_phone}</span>
          </div>
          <div className="detail-field">
            <span className="detail-label">Email</span>
            <span className="detail-value">{patient.owner_email || 'Not provided'}</span>
          </div>
          <div className="detail-field">
            <span className="detail-label">Address</span>
            <span className="detail-value">{patient.owner_address || 'Not provided'}</span>
          </div>
          <div className="detail-field">
            <span className="detail-label">Emergency Contact</span>
            <span className="detail-value">{patient.emergency_contact || 'Not provided'}</span>
          </div>
          <div className="detail-field">
            <span className="detail-label">Emergency Phone</span>
            <span className="detail-value">{patient.emergency_phone || 'Not provided'}</span>
          </div>
        </div>

        {patient.notes && (
          <div className="detail-section" style={{ gridColumn: '1 / -1' }}>
            <h3 className="detail-section-title">Notes</h3>
            <p style={{ margin: 0, color: 'var(--gray-700)' }}>{patient.notes}</p>
          </div>
        )}
      </div>

      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Patient</h3>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <div className="modal-content">
              <form onSubmit={handleEditSubmit}>
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label form-label-required">Name</label>
                    <input 
                      type="text"
                      className="input"
                      value={form.name}
                      onChange={(e) => setForm(prev => ({ ...prev, name: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label form-label-required">Species</label>
                    <select 
                      className="select"
                      value={form.species}
                      onChange={(e) => setForm(prev => ({ ...prev, species: e.target.value as any }))}
                      required
                    >
                      {SPECIES_OPTIONS.map(s => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label form-label-required">Breed</label>
                    <input 
                      type="text"
                      className="input"
                      value={form.breed}
                      onChange={(e) => setForm(prev => ({ ...prev, breed: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label form-label-required">Date of Birth</label>
                    <input 
                      type="date"
                      className="input"
                      value={form.date_of_birth}
                      onChange={(e) => setForm(prev => ({ ...prev, date_of_birth: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Gender</label>
                    <select 
                      className="select"
                      value={form.gender || ''}
                      onChange={(e) => setForm(prev => ({ ...prev, gender: e.target.value as any || undefined }))}
                    >
                      <option value="">Select gender</option>
                      {GENDER_OPTIONS.map(g => (
                        <option key={g} value={g}>{g}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Color</label>
                    <input 
                      type="text"
                      className="input"
                      value={form.color || ''}
                      onChange={(e) => setForm(prev => ({ ...prev, color: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Weight (kg)</label>
                    <input 
                      type="number"
                      step="0.1"
                      className="input"
                      value={form.weight || ''}
                      onChange={(e) => setForm(prev => ({ ...prev, weight: e.target.value ? Number(e.target.value) : undefined }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Microchip ID</label>
                    <input 
                      type="text"
                      className="input"
                      value={form.microchip_id || ''}
                      onChange={(e) => setForm(prev => ({ ...prev, microchip_id: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label form-label-required">Owner Name</label>
                    <input 
                      type="text"
                      className="input"
                      value={form.owner_name}
                      onChange={(e) => setForm(prev => ({ ...prev, owner_name: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label form-label-required">Owner Phone</label>
                    <input 
                      type="tel"
                      className="input"
                      value={form.owner_phone}
                      onChange={(e) => setForm(prev => ({ ...prev, owner_phone: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Owner Email</label>
                    <input 
                      type="email"
                      className="input"
                      value={form.owner_email || ''}
                      onChange={(e) => setForm(prev => ({ ...prev, owner_email: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Emergency Contact</label>
                    <input 
                      type="text"
                      className="input"
                      value={form.emergency_contact || ''}
                      onChange={(e) => setForm(prev => ({ ...prev, emergency_contact: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Emergency Phone</label>
                    <input 
                      type="tel"
                      className="input"
                      value={form.emergency_phone || ''}
                      onChange={(e) => setForm(prev => ({ ...prev, emergency_phone: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select 
                      className="select"
                      value={form.status || 'active'}
                      onChange={(e) => setForm(prev => ({ ...prev, status: e.target.value as any }))}
                    >
                      {PATIENT_STATUS_OPTIONS.map(s => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group form-grid-full">
                    <label className="form-label">Owner Address</label>
                    <input 
                      type="text"
                      className="input"
                      value={form.owner_address || ''}
                      onChange={(e) => setForm(prev => ({ ...prev, owner_address: e.target.value }))}
                    />
                  </div>
                  <div className="form-group form-grid-full">
                    <label className="form-label">Notes</label>
                    <textarea 
                      className="textarea"
                      rows={3}
                      value={form.notes || ''}
                      onChange={(e) => setForm(prev => ({ ...prev, notes: e.target.value }))}
                    />
                  </div>
                </div>
                <div className="form-actions">
                  <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary">
                    Update Patient
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  )
}