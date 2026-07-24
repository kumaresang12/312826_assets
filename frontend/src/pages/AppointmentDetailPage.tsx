import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_appointment, update_appointment, get_doctors, get_patients } from '../api-client'
import type { AppointmentResponse, AppointmentRequest, DoctorResponse, PatientResponse } from '../types'
import { APPOINTMENT_TYPE_OPTIONS, APPOINTMENT_STATUS_OPTIONS } from '../types'

export default function AppointmentDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [appointment, setAppointment] = useState<AppointmentResponse | null>(null)
  const [doctors, setDoctors] = useState<DoctorResponse[]>([])
  const [patients, setPatients] = useState<PatientResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [showEditModal, setShowEditModal] = useState(false)
  const [form, setForm] = useState<AppointmentRequest>({
    patient_id: '',
    doctor_id: '',
    appointment_date: '',
    appointment_time: '',
    appointment_type: 'consultation',
    duration_minutes: 30,
    status: 'scheduled'
  })

  const loadData = async () => {
    if (!id) return
    try {
      setError(null)
      const [appointmentData, doctorsData, patientsData] = await Promise.all([
        get_appointment(id),
        get_doctors(),
        get_patients({ page_size: 1000 })
      ])
      setAppointment(appointmentData)
      setDoctors(doctorsData.doctors)
      setPatients(patientsData.patients)
      setForm(appointmentData)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [id])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!appointment) return
    try {
      const updated = await update_appointment(appointment.id, form)
      setAppointment(updated)
      setShowEditModal(false)
      setToast('Appointment updated successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  if (loading) return <div className="loading">Loading appointment details...</div>
  if (error) return <div className="error">{error}</div>
  if (!appointment) return <div className="error">Appointment not found</div>

  return (
    <div>
      <div className="actions-bar">
        <div className="actions-left">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>
            ← Back
          </button>
          <h1 className="page-title">Appointment Details</h1>
        </div>
        <div className="actions-right">
          <button className="btn btn-primary" onClick={() => setShowEditModal(true)}>
            Edit Appointment
          </button>
        </div>
      </div>

      <div className="detail-grid">
        <div className="detail-section">
          <h3 className="detail-section-title">Appointment Information</h3>
          <div className="detail-field">
            <span className="detail-label">Date</span>
            <span className="detail-value">{appointment.appointment_date}</span>
          </div>
          <div className="detail-field">
            <span className="detail-label">Time</span>
            <span className="detail-value">{appointment.appointment_time}</span>
          </div>
          <div className="detail-field">
            <span className="detail-label">Duration</span>
            <span className="detail-value">{appointment.duration_minutes || 30} minutes</span>
          </div>
          <div className="detail-field">
            <span className="detail-label">Type</span>
            <span className="detail-value">{appointment.appointment_type.replace('_', ' ')}</span>
          </div>
          <div className="detail-field">
            <span className="detail-label">Status</span>
            <span className="detail-value">
              <span className={`status-pill status-${appointment.status}`}>
                {appointment.status?.replace('_', ' ')}
              </span>
            </span>
          </div>
          <div className="detail-field">
            <span className="detail-label">Created</span>
            <span className="detail-value">{new Date(appointment.created_at).toLocaleDateString()}</span>
          </div>
        </div>

        <div className="detail-section">
          <h3 className="detail-section-title">Patient & Doctor</h3>
          <div className="detail-field">
            <span className="detail-label">Patient</span>
            <span className="detail-value">{appointment.patient_name}</span>
          </div>
          <div className="detail-field">
            <span className="detail-label">Doctor</span>
            <span className="detail-value">{appointment.doctor_name}</span>
          </div>
          <div className="detail-field">
            <span className="detail-label">Reason</span>
            <span className="detail-value">{appointment.reason || 'Not specified'}</span>
          </div>
        </div>

        {appointment.notes && (
          <div className="detail-section" style={{ gridColumn: '1 / -1' }}>
            <h3 className="detail-section-title">Notes</h3>
            <p style={{ margin: 0, color: 'var(--gray-700)' }}>{appointment.notes}</p>
          </div>
        )}
      </div>

      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Appointment</h3>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <div className="modal-content">
              <form onSubmit={handleEditSubmit}>
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label form-label-required">Patient</label>
                    <select 
                      className="select"
                      value={form.patient_id}
                      onChange={(e) => setForm(prev => ({ ...prev, patient_id: e.target.value }))}
                      required
                    >
                      <option value="">Select patient</option>
                      {patients.map(p => (
                        <option key={p.id} value={p.id}>{p.name} - {p.owner_name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label form-label-required">Doctor</label>
                    <select 
                      className="select"
                      value={form.doctor_id}
                      onChange={(e) => setForm(prev => ({ ...prev, doctor_id: e.target.value }))}
                      required
                    >
                      <option value="">Select doctor</option>
                      {doctors.map(d => (
                        <option key={d.id} value={d.id}>{d.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label form-label-required">Date</label>
                    <input 
                      type="date"
                      className="input"
                      value={form.appointment_date}
                      onChange={(e) => setForm(prev => ({ ...prev, appointment_date: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label form-label-required">Time</label>
                    <input 
                      type="time"
                      className="input"
                      value={form.appointment_time}
                      onChange={(e) => setForm(prev => ({ ...prev, appointment_time: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label form-label-required">Type</label>
                    <select 
                      className="select"
                      value={form.appointment_type}
                      onChange={(e) => setForm(prev => ({ ...prev, appointment_type: e.target.value as any }))}
                      required
                    >
                      {APPOINTMENT_TYPE_OPTIONS.map(t => (
                        <option key={t} value={t}>{t.replace('_', ' ')}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Duration (minutes)</label>
                    <input 
                      type="number"
                      className="input"
                      value={form.duration_minutes || 30}
                      onChange={(e) => setForm(prev => ({ ...prev, duration_minutes: Number(e.target.value) }))}
                      min={15}
                      max={480}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select 
                      className="select"
                      value={form.status || 'scheduled'}
                      onChange={(e) => setForm(prev => ({ ...prev, status: e.target.value as any }))}
                    >
                      {APPOINTMENT_STATUS_OPTIONS.map(s => (
                        <option key={s} value={s}>{s.replace('_', ' ')}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group form-grid-full">
                    <label className="form-label">Reason</label>
                    <input 
                      type="text"
                      className="input"
                      value={form.reason || ''}
                      onChange={(e) => setForm(prev => ({ ...prev, reason: e.target.value }))}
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
                    Update Appointment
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