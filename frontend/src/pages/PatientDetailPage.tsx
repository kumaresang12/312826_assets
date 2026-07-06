import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import type { PatientResponse, PatientRequest } from '../types'
import { PATIENT_STATUS_OPTIONS, GENDER_OPTIONS } from '../types'
import { get_patient, update_patient } from '../api-client'

export default function PatientDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [patient, setPatient] = useState<PatientResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editForm, setEditForm] = useState<PatientRequest | null>(null)

  const loadPatient = async () => {
    if (!id) return
    setLoading(true)
    setError(null)
    try {
      const response = await get_patient(id)
      setPatient(response)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadPatient()
  }, [id])

  const handleEdit = () => {
    if (!patient) return
    setEditForm({
      first_name: patient.first_name,
      last_name: patient.last_name,
      date_of_birth: patient.date_of_birth,
      gender: patient.gender,
      phone: patient.phone,
      email: patient.email,
      address: patient.address || '',
      emergency_contact_name: patient.emergency_contact_name || '',
      emergency_contact_phone: patient.emergency_contact_phone || '',
      insurance_provider: patient.insurance_provider || '',
      insurance_number: patient.insurance_number || '',
      allergies: patient.allergies || '',
      medical_history: patient.medical_history || '',
      status: patient.status
    })
    setShowEditModal(true)
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!patient || !editForm) return
    
    try {
      const updatedPatient = await update_patient(patient.id, editForm)
      setPatient(updatedPatient)
      setShowEditModal(false)
      setEditForm(null)
      setToast('Patient updated successfully')
      setTimeout(() => setToast(null), 3000)
    } catch (err) {
      setToast((err as Error).message)
      setTimeout(() => setToast(null), 3000)
    }
  }

  const getStatusPill = (status: string) => {
    const className = `pill pill-${status}`
    return <span className={className}>{status.charAt(0).toUpperCase() + status.slice(1)}</span>
  }

  if (loading) {
    return <div className="loading">Loading patient...</div>
  }

  if (error) {
    return <div className="error">Error loading patient: {error}</div>
  }

  if (!patient) {
    return <div className="error">Patient not found</div>
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Patient Details</h1>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>
            Back
          </button>
          <button className="btn btn-primary" onClick={handleEdit}>
            Edit
          </button>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">{patient.first_name} {patient.last_name}</h2>
        </div>
        <div className="card-content">
          <div className="detail-grid">
            <div className="detail-field">
              <div className="detail-label">MRN</div>
              <div className="detail-value">{patient.mrn}</div>
            </div>
            
            <div className="detail-field">
              <div className="detail-label">Status</div>
              <div className="detail-value">{getStatusPill(patient.status)}</div>
            </div>
            
            <div className="detail-field">
              <div className="detail-label">Date of Birth</div>
              <div className="detail-value">{patient.date_of_birth}</div>
            </div>
            
            <div className="detail-field">
              <div className="detail-label">Gender</div>
              <div className="detail-value">
                {patient.gender ? patient.gender.charAt(0).toUpperCase() + patient.gender.slice(1).replace('_', ' ') : 'N/A'}
              </div>
            </div>
            
            <div className="detail-field">
              <div className="detail-label">Phone</div>
              <div className="detail-value">{patient.phone}</div>
            </div>
            
            <div className="detail-field">
              <div className="detail-label">Email</div>
              <div className="detail-value">{patient.email}</div>
            </div>
            
            <div className="detail-field">
              <div className="detail-label">Address</div>
              <div className="detail-value">{patient.address || 'N/A'}</div>
            </div>
            
            <div className="detail-field">
              <div className="detail-label">Emergency Contact</div>
              <div className="detail-value">
                {patient.emergency_contact_name ? 
                  `${patient.emergency_contact_name} - ${patient.emergency_contact_phone}` : 
                  'N/A'
                }
              </div>
            </div>
            
            <div className="detail-field">
              <div className="detail-label">Insurance</div>
              <div className="detail-value">
                {patient.insurance_provider ? 
                  `${patient.insurance_provider} (${patient.insurance_number})` : 
                  'N/A'
                }
              </div>
            </div>
            
            <div className="detail-field">
              <div className="detail-label">Created</div>
              <div className="detail-value">{new Date(patient.created_at).toLocaleString()}</div>
            </div>
            
            <div className="detail-field">
              <div className="detail-label">Last Updated</div>
              <div className="detail-value">{new Date(patient.updated_at).toLocaleString()}</div>
            </div>
          </div>
          
          {patient.allergies && (
            <div className="detail-field" style={{ marginTop: '1rem' }}>
              <div className="detail-label">Allergies</div>
              <div className="detail-value">{patient.allergies}</div>
            </div>
          )}
          
          {patient.medical_history && (
            <div className="detail-field" style={{ marginTop: '1rem' }}>
              <div className="detail-label">Medical History</div>
              <div className="detail-value">{patient.medical_history}</div>
            </div>
          )}
          
          <div style={{ marginTop: '2rem', display: 'flex', gap: '1rem' }}>
            <button 
              className="btn btn-secondary" 
              onClick={() => navigate(`/appointments?patient_id=${patient.id}`)}
            >
              View Appointments
            </button>
            <button 
              className="btn btn-secondary" 
              onClick={() => navigate(`/medical-records?patient_id=${patient.id}`)}
            >
              View Medical Records
            </button>
          </div>
        </div>
      </div>

      {showEditModal && editForm && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Edit Patient</h2>
              <button 
                className="icon-btn" 
                onClick={() => setShowEditModal(false)}
              >
                ✕
              </button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">First Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.first_name}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, first_name: e.target.value } : null)}
                    required
                  />
                </div>
                
                <div className="form-group">
                  <label className="form-label">Last Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.last_name}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, last_name: e.target.value } : null)}
                    required
                  />
                </div>
                
                <div className="form-group">
                  <label className="form-label">Date of Birth *</label>
                  <input
                    type="date"
                    className="form-input"
                    value={editForm.date_of_birth}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, date_of_birth: e.target.value } : null)}
                    required
                  />
                </div>
                
                <div className="form-group">
                  <label className="form-label">Gender</label>
                  <select
                    className="form-input"
                    value={editForm.gender || ''}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, gender: e.target.value as any } : null)}
                  >
                    {GENDER_OPTIONS.map(gender => (
                      <option key={gender} value={gender}>
                        {gender.charAt(0).toUpperCase() + gender.slice(1).replace('_', ' ')}
                      </option>
                    ))}
                  </select>
                </div>
                
                <div className="form-group">
                  <label className="form-label">Phone *</label>
                  <input
                    type="tel"
                    className="form-input"
                    value={editForm.phone}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, phone: e.target.value } : null)}
                    required
                  />
                </div>
                
                <div className="form-group">
                  <label className="form-label">Email *</label>
                  <input
                    type="email"
                    className="form-input"
                    value={editForm.email}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, email: e.target.value } : null)}
                    required
                  />
                </div>
                
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-input"
                    value={editForm.status || 'active'}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, status: e.target.value as any } : null)}
                  >
                    {PATIENT_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>
                        {status.charAt(0).toUpperCase() + status.slice(1)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              
              <div className="form-actions">
                <button 
                  type="button" 
                  className="btn btn-secondary" 
                  onClick={() => setShowEditModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update Patient
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('Error') ? 'toast-error' : 'toast-success'}`}>
          {toast}
        </div>
      )}
    </div>
  )
}