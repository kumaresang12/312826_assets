import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import type { AppointmentResponse, AppointmentRequest } from '../types'
import { APPOINTMENT_TYPE_OPTIONS, APPOINTMENT_STATUS_OPTIONS } from '../types'
import { get_appointment, update_appointment } from '../api-client'

export default function AppointmentDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [appointment, setAppointment] = useState<AppointmentResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editForm, setEditForm] = useState<AppointmentRequest | null>(null)

  const loadAppointment = async () => {
    if (!id) return
    setLoading(true)
    setError(null)
    try {
      const response = await get_appointment(id)
      setAppointment(response)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadAppointment()
  }, [id])

  const handleEdit = () => {
    if (!appointment) return
    setEditForm({
      patient_id: appointment.patient_id,
      appointment_datetime: appointment.appointment_datetime,
      appointment_type: appointment.appointment_type,
      provider_name: appointment.provider_name,
      department: appointment.department || '',
      reason: appointment.reason || '',
      notes: appointment.notes || '',
      status: appointment.status
    })
    setShowEditModal(true)
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!appointment || !editForm) return
    
    try {
      const updatedAppointment = await update_appointment(appointment.id, editForm)
      setAppointment(updatedAppointment)
      setShowEditModal(false)
      setEditForm(null)
      setToast('Appointment updated successfully')
      setTimeout(() => setToast(null), 3000)
    } catch (err) {
      setToast((err as Error).message)
      setTimeout(() => setToast(null), 3000)
    }
  }

  const getStatusPill = (status: string) => {
    const className = `pill pill-${status.replace('_', '-')}`
    return <span className={className}>{status.charAt(0).toUpperCase() + status.slice(1).replace('_', ' ')}</span>
  }

  if (loading) {
    return <div className="loading">Loading appointment...</div>
  }

  if (error) {
    return <div className="error">Error loading appointment: {error}</div>
  }

  if (!appointment) {
    return <div className="error">Appointment not found</div>
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Appointment Details</h1>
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
          <h2 className="card-title">Appointment with {appointment.patient_name}</h2>
        </div>
        <div className="card-content">
          <div className="detail-grid">
            <div className="detail-field">
              <div className="detail-label">Patient</div>
              <div className="detail-value">{appointment.patient_name}</div>
            </div>
            
            <div className="detail-field">
              <div className="detail-label">Date & Time</div>
              <div className="detail-value">{new Date(appointment.appointment_datetime).toLocaleString()}</div>
            </div>
            
            <div className="detail-field">
              <div className="detail-label">Type</div>
              <div className="detail-value">
                {appointment.appointment_type.charAt(0).toUpperCase() + appointment.appointment_type.slice(1).replace('_', ' ')}
              </div>
            </div>
            
            <div className="detail-field">
              <div className="detail-label">Status</div>
              <div className="detail-value">{getStatusPill(appointment.status)}</div>
            </div>
            
            <div className="detail-field">
              <div className="detail-label">Provider</div>
              <div className="detail-value">{appointment.provider_name}</div>
            </div>
            
            <div className="detail-field">
              <div className="detail-label">Department</div>
              <div className="detail-value">{appointment.department || 'N/A'}</div>
            </div>
            
            <div className="detail-field">
              <div className="detail-label">Created</div>
              <div className="detail-value">{new Date(appointment.created_at).toLocaleString()}</div>
            </div>
            
            <div className="detail-field">
              <div className="detail-label">Last Updated</div>
              <div className="detail-value">{new Date(appointment.updated_at).toLocaleString()}</div>
            </div>
          </div>
          
          {appointment.reason && (
            <div className="detail-field" style={{ marginTop: '1rem' }}>
              <div className="detail-label">Reason</div>
              <div className="detail-value">{appointment.reason}</div>
            </div>
          )}
          
          {appointment.notes && (
            <div className="detail-field" style={{ marginTop: '1rem' }}>
              <div className="detail-label">Notes</div>
              <div className="detail-value">{appointment.notes}</div>
            </div>
          )}
          
          <div style={{ marginTop: '2rem' }}>
            <button 
              className="btn btn-secondary" 
              onClick={() => navigate(`/patients/${appointment.patient_id}`)}
            >
              View Patient
            </button>
          </div>
        </div>
      </div>

      {showEditModal && editForm && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Edit Appointment</h2>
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
                  <label className="form-label">Date & Time *</label>
                  <input
                    type="datetime-local"
                    className="form-input"
                    value={editForm.appointment_datetime}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, appointment_datetime: e.target.value } : null)}
                    required
                  />
                </div>
                
                <div className="form-group">
                  <label className="form-label">Type *</label>
                  <select
                    className="form-input"
                    value={editForm.appointment_type}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, appointment_type: e.target.value as any } : null)}
                    required
                  >
                    {APPOINTMENT_TYPE_OPTIONS.map(type => (
                      <option key={type} value={type}>
                        {type.charAt(0).toUpperCase() + type.slice(1).replace('_', ' ')}
                      </option>
                    ))}
                  </select>
                </div>
                
                <div className="form-group">
                  <label className="form-label">Provider Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.provider_name}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, provider_name: e.target.value } : null)}
                    required
                  />
                </div>
                
                <div className="form-group">
                  <label className="form-label">Department</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.department}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, department: e.target.value } : null)}
                  />
                </div>
                
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-input"
                    value={editForm.status || 'scheduled'}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, status: e.target.value as any } : null)}
                  >
                    {APPOINTMENT_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>
                        {status.charAt(0).toUpperCase() + status.slice(1).replace('_', ' ')}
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
                  Update Appointment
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