import { useState, useEffect } from 'react'
import DataTable from '../components/DataTable'
import { get_appointments, create_appointment, update_appointment, get_doctors, get_patients } from '../api-client'
import type { AppointmentResponse, AppointmentRequest, AppointmentUpdateRequest, AppointmentListParams, DoctorResponse, PatientResponse } from '../types'
import { APPOINTMENT_STATUS_OPTIONS } from '../types'

export default function AppointmentsPage() {
  const [appointments, setAppointments] = useState<AppointmentResponse[]>([])
  const [doctors, setDoctors] = useState<DoctorResponse[]>([])
  const [patients, setPatients] = useState<PatientResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [editingAppointment, setEditingAppointment] = useState<AppointmentResponse | null>(null)
  const [filters, setFilters] = useState<AppointmentListParams>({})

  const [createForm, setCreateForm] = useState<AppointmentRequest>({
    patient_id: '',
    doctor_id: '',
    appointment_datetime: '',
    reason: ''
  })

  const [editForm, setEditForm] = useState<AppointmentUpdateRequest | null>(null)

  const loadAppointments = async (filterParams: AppointmentListParams = {}) => {
    try {
      setLoading(true)
      const response = await get_appointments(filterParams)
      setAppointments(response.items)
      setError(null)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadDoctors = async () => {
    try {
      const doctorsList = await get_doctors()
      setDoctors(doctorsList)
    } catch (err) {
      console.error('Failed to load doctors:', err)
    }
  }

  const loadPatients = async () => {
    try {
      const patientsList = await get_patients({ page_size: 100 })
      setPatients(patientsList.items)
    } catch (err) {
      console.error('Failed to load patients:', err)
    }
  }

  useEffect(() => {
    loadAppointments(filters)
  }, [filters])

  useEffect(() => {
    loadDoctors()
    loadPatients()
  }, [])

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newAppointment = await create_appointment(createForm)
      setAppointments(prev => [newAppointment, ...prev])
      setShowCreateModal(false)
      setCreateForm({
        patient_id: '',
        doctor_id: '',
        appointment_datetime: '',
        reason: ''
      })
      setToast('Appointment created successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingAppointment || !editForm) return
    try {
      const updatedAppointment = await update_appointment(editingAppointment.id, editForm)
      setAppointments(prev => prev.map(a => a.id === updatedAppointment.id ? updatedAppointment : a))
      setEditingAppointment(null)
      setEditForm(null)
      setToast('Appointment updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const startEdit = (appointment: AppointmentResponse) => {
    setEditingAppointment(appointment)
    setEditForm({
      appointment_datetime: appointment.appointment_datetime,
      reason: appointment.reason,
      notes: appointment.notes || '',
      status: appointment.status
    })
  }

  const formatDateTime = (dateTime: string) => {
    return new Date(dateTime).toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const columns = [
    { 
      key: 'appointment_datetime' as keyof AppointmentResponse, 
      header: 'Date & Time',
      render: (value: AppointmentResponse[keyof AppointmentResponse]) => formatDateTime(String(value))
    },
    { key: 'patient_name' as keyof AppointmentResponse, header: 'Patient' },
    { key: 'doctor_name' as keyof AppointmentResponse, header: 'Doctor' },
    { key: 'reason' as keyof AppointmentResponse, header: 'Reason' },
    { 
      key: 'status' as keyof AppointmentResponse, 
      header: 'Status',
      render: (value: AppointmentResponse[keyof AppointmentResponse]) => (
        <span className={`status-pill status-${value}`}>
          {String(value).replace('_', ' ').charAt(0).toUpperCase() + String(value).replace('_', ' ').slice(1)}
        </span>
      )
    },
    {
      key: 'id' as keyof AppointmentResponse,
      header: 'Actions',
      render: (_: AppointmentResponse[keyof AppointmentResponse], row: AppointmentResponse) => (
        <div className="actions">
          <button className="btn btn-sm btn-secondary" onClick={() => startEdit(row)}>
            Edit
          </button>
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Appointments</h1>
        <p className="page-subtitle">Schedule and manage patient appointments</p>
      </div>

      {error && (
        <div className="error">
          {error}
        </div>
      )}

      <div className="card">
        <div className="filters">
          <div className="filter-group">
            <label className="filter-label">Patient</label>
            <select
              className="select"
              value={filters.patient_id || ''}
              onChange={(e) => setFilters(prev => ({ ...prev, patient_id: e.target.value }))}
            >
              <option value="">All Patients</option>
              {patients.map(patient => (
                <option key={patient.id} value={patient.id}>
                  {patient.first_name} {patient.last_name}
                </option>
              ))}
            </select>
          </div>
          <div className="filter-group">
            <label className="filter-label">Doctor</label>
            <select
              className="select"
              value={filters.doctor_id || ''}
              onChange={(e) => setFilters(prev => ({ ...prev, doctor_id: e.target.value }))}
            >
              <option value="">All Doctors</option>
              {doctors.map(doctor => (
                <option key={doctor.id} value={doctor.id}>
                  Dr. {doctor.first_name} {doctor.last_name}
                </option>
              ))}
            </select>
          </div>
          <div className="filter-group">
            <label className="filter-label">Status</label>
            <select
              className="select"
              value={filters.status || ''}
              onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value }))}
            >
              <option value="">All</option>
              {APPOINTMENT_STATUS_OPTIONS.map(status => (
                <option key={status} value={status}>
                  {status.replace('_', ' ').charAt(0).toUpperCase() + status.replace('_', ' ').slice(1)}
                </option>
              ))}
            </select>
          </div>
          <div className="filter-group">
            <label className="filter-label">From Date</label>
            <input
              type="date"
              className="input"
              value={filters.date_from || ''}
              onChange={(e) => setFilters(prev => ({ ...prev, date_from: e.target.value }))}
            />
          </div>
          <div className="filter-group">
            <label className="filter-label">To Date</label>
            <input
              type="date"
              className="input"
              value={filters.date_to || ''}
              onChange={(e) => setFilters(prev => ({ ...prev, date_to: e.target.value }))}
            />
          </div>
          <div className="filter-group">
            <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
              + Schedule Appointment
            </button>
          </div>
        </div>

        <DataTable
          data={appointments}
          columns={columns}
          loading={loading}
          emptyMessage="No appointments scheduled"
        />
      </div>

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Schedule New Appointment</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <form onSubmit={handleCreateSubmit}>
                <div className="form-group">
                  <label className="form-label">Patient *</label>
                  <select
                    className="form-control"
                    value={createForm.patient_id}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, patient_id: e.target.value }))}
                    required
                  >
                    <option value="">Select Patient</option>
                    {patients.map(patient => (
                      <option key={patient.id} value={patient.id}>
                        {patient.first_name} {patient.last_name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Doctor *</label>
                  <select
                    className="form-control"
                    value={createForm.doctor_id}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, doctor_id: e.target.value }))}
                    required
                  >
                    <option value="">Select Doctor</option>
                    {doctors.map(doctor => (
                      <option key={doctor.id} value={doctor.id}>
                        Dr. {doctor.first_name} {doctor.last_name} - {doctor.specialization}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Date & Time *</label>
                  <input
                    type="datetime-local"
                    className="form-control"
                    value={createForm.appointment_datetime}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, appointment_datetime: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Reason *</label>
                  <textarea
                    className="form-control textarea"
                    value={createForm.reason}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, reason: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-actions">
                  <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary">
                    Schedule Appointment
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {editingAppointment && editForm && (
        <div className="modal-overlay" onClick={() => setEditingAppointment(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Appointment</h2>
              <button className="modal-close" onClick={() => setEditingAppointment(null)}>×</button>
            </div>
            <div className="modal-body">
              <form onSubmit={handleEditSubmit}>
                <div className="form-group">
                  <label className="form-label">Date & Time</label>
                  <input
                    type="datetime-local"
                    className="form-control"
                    value={editForm.appointment_datetime || ''}
                    onChange={(e) => setEditForm(prev => prev ? ({ ...prev, appointment_datetime: e.target.value }) : null)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Reason</label>
                  <textarea
                    className="form-control textarea"
                    value={editForm.reason || ''}
                    onChange={(e) => setEditForm(prev => prev ? ({ ...prev, reason: e.target.value }) : null)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-control"
                    value={editForm.status || 'scheduled'}
                    onChange={(e) => setEditForm(prev => prev ? ({ ...prev, status: e.target.value as 'scheduled' | 'confirmed' | 'in_progress' | 'completed' | 'cancelled' | 'no_show' }) : null)}
                  >
                    {APPOINTMENT_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>
                        {status.replace('_', ' ').charAt(0).toUpperCase() + status.replace('_', ' ').slice(1)}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea
                    className="form-control textarea"
                    value={editForm.notes || ''}
                    onChange={(e) => setEditForm(prev => prev ? ({ ...prev, notes: e.target.value }) : null)}
                  />
                </div>
                <div className="form-actions">
                  <button type="button" className="btn btn-secondary" onClick={() => setEditingAppointment(null)}>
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

      {toast && (
        <div className="toast">
          {toast}
          <button className="modal-close" onClick={() => setToast(null)}>×</button>
        </div>
      )}
    </div>
  )
}