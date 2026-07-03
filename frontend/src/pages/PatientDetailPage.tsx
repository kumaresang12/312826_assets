import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_patient, update_patient } from '../api-client'
import { INSURANCE_STATUS_OPTIONS } from '../types'
import type { PatientResponse, UpdatePatientInput, InsuranceStatus } from '../types'

export default function PatientDetailPage() {
  const { id } = useParams<{ id: string }>()
  const [patient, setPatient] = useState<PatientResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editForm, setEditForm] = useState<UpdatePatientInput | null>(null)
  const navigate = useNavigate()

  useEffect(() => {
    if (id) loadPatient()
  }, [id])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const loadPatient = async () => {
    if (!id) return
    setLoading(true)
    try {
      const data = await get_patient(id)
      setPatient(data)
      setError(null)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!id || !editForm) return
    try {
      const updatedPatient = await update_patient(id, editForm)
      setPatient(updatedPatient)
      setShowEditModal(false)
      setEditForm(null)
      setToast('Patient updated successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  if (loading) return <div className="loading">Loading patient details...</div>
  if (error) return <div className="error">{error}</div>
  if (!patient) return <div className="error">Patient not found</div>

  return (
    <>
      {toast && (
        <div className="toast">
          {toast}
        </div>
      )}

      <div className="actions">
        <button className="btn" onClick={() => navigate(-1)}>
          ← Back
        </button>
        <button 
          className="btn btn-primary" 
          onClick={() => {
            setEditForm(patient)
            setShowEditModal(true)
          }}
        >
          Edit Patient
        </button>
      </div>

      <div className="detail-grid">
        <div className="detail-section">
          <h3>Patient Information</h3>
          <div className="detail-field">
            <span className="detail-label">Patient Number</span>
            <span className="detail-value monospace">{patient.patient_number}</span>
          </div>
          <div className="detail-field">
            <span className="detail-label">Name</span>
            <span className="detail-value">{patient.first_name} {patient.last_name}</span>
          </div>
          <div className="detail-field">
            <span className="detail-label">Date of Birth</span>
            <span className="detail-value">{new Date(patient.date_of_birth).toLocaleDateString()}</span>
          </div>
          <div className="detail-field">
            <span className="detail-label">SSN</span>
            <span className="detail-value monospace">{patient.ssn}</span>
          </div>
          <div className="detail-field">
            <span className="detail-label">Phone</span>
            <span className="detail-value">{patient.phone || 'Not provided'}</span>
          </div>
          <div className="detail-field">
            <span className="detail-label">Email</span>
            <span className="detail-value">{patient.email || 'Not provided'}</span>
          </div>
          <div className="detail-field">
            <span className="detail-label">Address</span>
            <span className="detail-value">{patient.address || 'Not provided'}</span>
          </div>
        </div>

        <div className="detail-section">
          <h3>Insurance Information</h3>
          <div className="detail-field">
            <span className="detail-label">Provider</span>
            <span className="detail-value">{patient.insurance_provider || 'Not provided'}</span>
          </div>
          <div className="detail-field">
            <span className="detail-label">Policy Number</span>
            <span className="detail-value">{patient.insurance_policy_number || 'Not provided'}</span>
          </div>
          <div className="detail-field">
            <span className="detail-label">Status</span>
            <span className={`pill ${patient.insurance_status}`}>{patient.insurance_status}</span>
          </div>
          <div className="detail-field">
            <span className="detail-label">Created</span>
            <span className="detail-value">{new Date(patient.created_at).toLocaleDateString()}</span>
          </div>
          <div className="detail-field">
            <span className="detail-label">Last Updated</span>
            <span className="detail-value">{new Date(patient.updated_at).toLocaleDateString()}</span>
          </div>
        </div>
      </div>

      {showEditModal && editForm && (
        <div className="modal" onClick={(e) => e.target === e.currentTarget && setShowEditModal(false)}>
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Edit Patient</h3>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <form className="form" onSubmit={handleEditSubmit}>
                <div className="form-group">
                  <label className="form-label required">First Name</label>
                  <input
                    type="text"
                    className="input"
                    required
                    value={editForm.first_name}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, first_name: e.target.value } : null)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label required">Last Name</label>
                  <input
                    type="text"
                    className="input"
                    required
                    value={editForm.last_name}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, last_name: e.target.value } : null)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label required">Date of Birth</label>
                  <input
                    type="date"
                    className="input"
                    required
                    value={editForm.date_of_birth}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, date_of_birth: e.target.value } : null)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label required">SSN</label>
                  <input
                    type="text"
                    className="input"
                    required
                    value={editForm.ssn}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, ssn: e.target.value } : null)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input
                    type="tel"
                    className="input"
                    value={editForm.phone || ''}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, phone: e.target.value } : null)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input
                    type="email"
                    className="input"
                    value={editForm.email || ''}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, email: e.target.value } : null)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Address</label>
                  <textarea
                    className="textarea"
                    value={editForm.address || ''}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, address: e.target.value } : null)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Insurance Provider</label>
                  <input
                    type="text"
                    className="input"
                    value={editForm.insurance_provider || ''}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, insurance_provider: e.target.value } : null)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Insurance Policy Number</label>
                  <input
                    type="text"
                    className="input"
                    value={editForm.insurance_policy_number || ''}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, insurance_policy_number: e.target.value } : null)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Insurance Status</label>
                  <select
                    className="select"
                    value={editForm.insurance_status}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, insurance_status: e.target.value as InsuranceStatus } : null)}
                  >
                    {INSURANCE_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
                <div className="form-actions">
                  <button type="button" className="btn" onClick={() => setShowEditModal(false)}>Cancel</button>
                  <button type="submit" className="btn btn-primary">Update Patient</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </>
  )
}