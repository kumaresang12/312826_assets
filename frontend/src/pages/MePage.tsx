import { useState, useEffect } from 'react'
import { get_patient_profile, get_doctor_profile, get_patient_appointments, get_doctor_appointments, get_all_appointments, update_patient_profile } from '../api-client'
import type { PatientResponse, DoctorResponse, AppointmentListResponse, PatientUpdateRequest } from '../types'

export default function MePage() {
  const [profile, setProfile] = useState<PatientResponse | DoctorResponse | null>(null)
  const [appointments, setAppointments] = useState<AppointmentListResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [editModalOpen, setEditModalOpen] = useState(false)
  const [form, setForm] = useState<PatientUpdateRequest>({})
  const [toast, setToast] = useState<string | null>(null)

  const userRole = localStorage.getItem('user_role') as 'PATIENT' | 'DOCTOR' | 'ADMIN'

  useEffect(() => {
    const loadData = async () => {
      try {
        let profileData
        let appointmentData

        if (userRole === 'PATIENT') {
          profileData = await get_patient_profile()
          appointmentData = await get_patient_appointments({ page: 1 })
        } else if (userRole === 'DOCTOR') {
          profileData = await get_doctor_profile()
          appointmentData = await get_doctor_appointments({ date: new Date().toISOString().split('T')[0] })
        } else {
          appointmentData = await get_all_appointments({ page: 1 })
        }

        setProfile(profileData || null)
        setAppointments(appointmentData)
      } catch (err) {
        setToast((err as Error).message)
      } finally {
        setLoading(false)
      }
    }
    loadData()
  }, [userRole])

  const handleEditProfile = () => {
    if (profile && userRole === 'PATIENT') {
      const patient = profile as PatientResponse
      setForm({
        phone: patient.phone,
        medical_history: patient.medical_history,
        allergies: patient.allergies,
        emergency_contact_name: patient.emergency_contact_name,
        emergency_contact_phone: patient.emergency_contact_phone
      })
      setEditModalOpen(true)
    }
  }

  const handleUpdateProfile = async () => {
    try {
      const updated = await update_patient_profile(form)
      setProfile(updated)
      setEditModalOpen(false)
      setToast('Profile updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
      </div>
    )
  }

  const getStatusClassName = (status: string) => {
    switch (status) {
      case 'PENDING_APPROVAL': return 'status-pill status-pending'
      case 'CONFIRMED': return 'status-pill status-confirmed'
      case 'CANCELLED': return 'status-pill status-cancelled'
      case 'COMPLETED': return 'status-pill status-completed'
      case 'NO_SHOW': return 'status-pill status-no-show'
      default: return 'status-pill'
    }
  }

  return (
    <>
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Dashboard</h2>
        </div>

        {/* Profile Section */}
        {profile && (
          <div style={{ marginBottom: '2rem' }}>
            <div style={{ display: 'flex', justifyContent: 'between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3>Profile</h3>
              {userRole === 'PATIENT' && (
                <button className="btn btn-primary" onClick={handleEditProfile}>
                  Edit Profile
                </button>
              )}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
              <div>
                <strong>Name:</strong> {profile.first_name} {profile.last_name}
              </div>
              <div>
                <strong>Email:</strong> {profile.email}
              </div>
              {'specialization' in profile && (
                <div>
                  <strong>Specialization:</strong> {profile.specialization}
                </div>
              )}
              {'phone' in profile && profile.phone && (
                <div>
                  <strong>Phone:</strong> {profile.phone}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Appointments Summary */}
        {appointments && (
          <div>
            <h3 style={{ marginBottom: '1rem' }}>Recent Appointments</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
              <div className="card" style={{ padding: '1rem' }}>
                <h4>Total</h4>
                <p style={{ fontSize: '2rem', fontWeight: 'bold', color: 'var(--primary)' }}>{appointments.total}</p>
              </div>
              <div className="card" style={{ padding: '1rem' }}>
                <h4>Pending</h4>
                <p style={{ fontSize: '2rem', fontWeight: 'bold', color: 'var(--warning)' }}>
                  {appointments.data.filter(a => a.status === 'PENDING_APPROVAL').length}
                </p>
              </div>
              <div className="card" style={{ padding: '1rem' }}>
                <h4>Confirmed</h4>
                <p style={{ fontSize: '2rem', fontWeight: 'bold', color: 'var(--success)' }}>
                  {appointments.data.filter(a => a.status === 'CONFIRMED').length}
                </p>
              </div>
            </div>
            
            {appointments.data.length > 0 && (
              <table className="table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Time</th>
                    <th>{userRole === 'PATIENT' ? 'Doctor' : 'Patient'}</th>
                    <th>Type</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {appointments.data.slice(0, 5).map(appointment => (
                    <tr key={appointment.id}>
                      <td>{new Date(appointment.appointment_date).toLocaleDateString()}</td>
                      <td>{appointment.start_time}</td>
                      <td>
                        {userRole === 'PATIENT' 
                          ? `${appointment.doctor.first_name} ${appointment.doctor.last_name}`
                          : `${appointment.patient.first_name} ${appointment.patient.last_name}`
                        }
                      </td>
                      <td>{appointment.appointment_type}</td>
                      <td>
                        <span className={getStatusClassName(appointment.status)}>
                          {appointment.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
      </div>

      {/* Edit Profile Modal */}
      {editModalOpen && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Edit Profile</h3>
              <button className="close-btn" onClick={() => setEditModalOpen(false)}>×</button>
            </div>
            <div className="form-group">
              <label className="form-label">Phone</label>
              <input
                type="text"
                className="form-input"
                value={form.phone || ''}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Medical History</label>
              <textarea
                className="form-input"
                value={form.medical_history || ''}
                onChange={(e) => setForm({ ...form, medical_history: e.target.value })}
                rows={3}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Allergies</label>
              <textarea
                className="form-input"
                value={form.allergies || ''}
                onChange={(e) => setForm({ ...form, allergies: e.target.value })}
                rows={2}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Emergency Contact Name</label>
              <input
                type="text"
                className="form-input"
                value={form.emergency_contact_name || ''}
                onChange={(e) => setForm({ ...form, emergency_contact_name: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Emergency Contact Phone</label>
              <input
                type="text"
                className="form-input"
                value={form.emergency_contact_phone || ''}
                onChange={(e) => setForm({ ...form, emergency_contact_phone: e.target.value })}
              />
            </div>
            <div className="form-actions">
              <button className="btn btn-outline" onClick={() => setEditModalOpen(false)}>
                Cancel
              </button>
              <button className="btn btn-primary" onClick={handleUpdateProfile}>
                Update Profile
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast toast-success">
          {toast}
          <button onClick={() => setToast(null)} style={{ marginLeft: '1rem' }}>×</button>
        </div>
      )}
    </>
  )
}