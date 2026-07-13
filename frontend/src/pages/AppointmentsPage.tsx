import { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { 
  get_appointments, 
  create_appointment, 
  update_appointment, 
  delete_appointment,
  get_doctors
} from '../api-client'
import type { 
  AppointmentResponse, 
  AppointmentCreate, 
  AppointmentUpdate, 
  AppointmentListParams,
  AppointmentStatus,
  DoctorResponse
} from '../types'
import { APPOINTMENT_STATUS_OPTIONS } from '../types'

export default function AppointmentsPage() {
  const [appointments, setAppointments] = useState<AppointmentResponse[]>([])
  const [doctors, setDoctors] = useState<DoctorResponse[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editingAppointment, setEditingAppointment] = useState<AppointmentResponse | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [filters, setFilters] = useState<AppointmentListParams>({
    page: 1,
    page_size: 20
  })
  const [total, setTotal] = useState(0)

  const [createForm, setCreateForm] = useState<AppointmentCreate>({
    doctor_id: '',
    patient_name: '',
    patient_phone: '',
    patient_email: '',
    appointment_date: '',
    appointment_time: '',
    reason: '',
    notes: ''
  })

  const [editForm, setEditForm] = useState<AppointmentUpdate | null>(null)

  const loadAppointments = async (params: AppointmentListParams = {}) => {
    setLoading(true)
    setError(null)
    try {
      const response = await get_appointments(params)
      setAppointments(response.data)
      setTotal(response.total)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadDoctors = async () => {
    try {
      const response = await get_doctors({ page_size: 100 })
      setDoctors(response.data)
    } catch (e) {
      console.error('Failed to load doctors:', e)
    }
  }

  useEffect(() => {
    loadAppointments(filters)
  }, [filters])

  useEffect(() => {
    loadDoctors()
  }, [])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newAppointment = await create_appointment(createForm)
      setAppointments([...appointments, newAppointment])
      setShowCreateModal(false)
      setCreateForm({
        doctor_id: '',
        patient_name: '',
        patient_phone: '',
        patient_email: '',
        appointment_date: '',
        appointment_time: '',
        reason: '',
        notes: ''
      })
      setToast('Appointment created successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingAppointment || !editForm) return
    try {
      const updatedAppointment = await update_appointment(editingAppointment.id, editForm)
      setAppointments(appointments.map(a => a.id === updatedAppointment.id ? updatedAppointment : a))
      setShowEditModal(false)
      setEditingAppointment(null)
      setEditForm(null)
      setToast('Appointment updated successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const handleCancel = async (appointment: AppointmentResponse) => {
    if (!window.confirm(`Are you sure you want to cancel appointment ${appointment.appointment_number}?`)) return
    try {
      await delete_appointment(appointment.id)
      setAppointments(appointments.map(a => 
        a.id === appointment.id ? { ...a, status: 'cancelled' as AppointmentStatus } : a
      ))
      setToast('Appointment cancelled successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const handleEdit = (appointment: AppointmentResponse) => {
    setEditingAppointment(appointment)
    setEditForm({
      patient_name: appointment.patient_name,
      patient_phone: appointment.patient_phone,
      patient_email: appointment.patient_email,
      appointment_date: appointment.appointment_date,
      appointment_time: appointment.appointment_time,
      reason: appointment.reason,
      notes: appointment.notes,
      status: appointment.status
    })
    setShowEditModal(true)
  }

  const columns: Column<AppointmentResponse>[] = [
    { key: 'appointment_number', header: 'Appointment #' },
    { key: 'patient_name', header: 'Patient Name' },
    { key: 'doctor_name', header: 'Doctor' },
    {
      key: 'appointment_date',
      header: 'Date',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    { key: 'appointment_time', header: 'Time' },
    {
      key: 'status',
      header: 'Status',
      render: (value) => <span className={`status-pill status-${value}`}>{String(value)}</span>
    },
    { key: 'patient_phone', header: 'Phone' },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="icon-btn" onClick={() => handleEdit(row)} title="Edit">
            ✏️
          </button>
          <button className="icon-btn danger" onClick={() => handleCancel(row)} title="Cancel">
            ❌
          </button>
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Appointments</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          + Schedule Appointment
        </button>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Manage Appointments</h2>
          <button className="btn btn-secondary btn-sm" onClick={() => loadAppointments(filters)}>
            🔄 Refresh
          </button>
        </div>
        
        <div className="card-content">
          <div className="filters">
            <div className="filter-group">
              <label className="filter-label">Doctor</label>
              <select
                className="select"
                value={filters.doctor_id || ''}
                onChange={(e) => setFilters({ ...filters, doctor_id: e.target.value || undefined })}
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
                onChange={(e) => setFilters({ ...filters, status: e.target.value || undefined })}
              >
                <option value="">All</option>
                {APPOINTMENT_STATUS_OPTIONS.map(status => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </select>
            </div>
            <div className="filter-group">
              <label className="filter-label">Date From</label>
              <input
                type="date"
                className="input"
                value={filters.date_from || ''}
                onChange={(e) => setFilters({ ...filters, date_from: e.target.value || undefined })}
              />
            </div>
            <div className="filter-group">
              <label className="filter-label">Date To</label>
              <input
                type="date"
                className="input"
                value={filters.date_to || ''}
                onChange={(e) => setFilters({ ...filters, date_to: e.target.value || undefined })}
              />
            </div>
            <div className="filter-group">
              <label className="filter-label">Search</label>
              <input
                type="text"
                className="input"
                placeholder="Search appointments"
                value={filters.search || ''}
                onChange={(e) => setFilters({ ...filters, search: e.target.value || undefined })}
              />
            </div>
          </div>

          <DataTable data={appointments} columns={columns} loading={loading} error={error} />

          <div className="pagination">
            <div className="pagination-info">
              Showing {appointments.length} of {total} appointments
            </div>
          </div>
        </div>
      </div>

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Schedule Appointment</h3>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <form onSubmit={handleCreateSubmit}>
                <div className="form-group">
                  <label className="form-label">Doctor *</label>
                  <select
                    className="form-control"
                    required
                    value={createForm.doctor_id}
                    onChange={(e) => setCreateForm({ ...createForm, doctor_id: e.target.value })}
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
                  <label className="form-label">Patient Name *</label>
                  <input
                    type="text"
                    className="form-control"
                    required
                    value={createForm.patient_name}
                    onChange={(e) => setCreateForm({ ...createForm, patient_name: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Patient Phone *</label>
                  <input
                    type="tel"
                    className="form-control"
                    required
                    value={createForm.patient_phone}
                    onChange={(e) => setCreateForm({ ...createForm, patient_phone: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Patient Email</label>
                  <input
                    type="email"
                    className="form-control"
                    value={createForm.patient_email}
                    onChange={(e) => setCreateForm({ ...createForm, patient_email: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Appointment Date *</label>
                  <input
                    type="date"
                    className="form-control"
                    required
                    value={createForm.appointment_date}
                    onChange={(e) => setCreateForm({ ...createForm, appointment_date: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Appointment Time *</label>
                  <input
                    type="time"
                    className="form-control"
                    required
                    value={createForm.appointment_time}
                    onChange={(e) => setCreateForm({ ...createForm, appointment_time: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Reason</label>
                  <textarea
                    className="textarea"
                    value={createForm.reason}
                    onChange={(e) => setCreateForm({ ...createForm, reason: e.target.value })}
                    placeholder="Reason for appointment"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea
                    className="textarea"
                    value={createForm.notes}
                    onChange={(e) => setCreateForm({ ...createForm, notes: e.target.value })}
                    placeholder="Additional notes"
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

      {showEditModal && editForm && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Appointment</h3>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <form onSubmit={handleEditSubmit}>
                <div className="form-group">
                  <label className="form-label">Patient Name</label>
                  <input
                    type="text"
                    className="form-control"
                    value={editForm.patient_name || ''}
                    onChange={(e) => setEditForm({ ...editForm, patient_name: e.target.value || undefined })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Patient Phone</label>
                  <input
                    type="tel"
                    className="form-control"
                    value={editForm.patient_phone || ''}
                    onChange={(e) => setEditForm({ ...editForm, patient_phone: e.target.value || undefined })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Patient Email</label>
                  <input
                    type="email"
                    className="form-control"
                    value={editForm.patient_email || ''}
                    onChange={(e) => setEditForm({ ...editForm, patient_email: e.target.value || undefined })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Appointment Date</label>
                  <input
                    type="date"
                    className="form-control"
                    value={editForm.appointment_date || ''}
                    onChange={(e) => setEditForm({ ...editForm, appointment_date: e.target.value || undefined })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Appointment Time</label>
                  <input
                    type="time"
                    className="form-control"
                    value={editForm.appointment_time || ''}
                    onChange={(e) => setEditForm({ ...editForm, appointment_time: e.target.value || undefined })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Reason</label>
                  <textarea
                    className="textarea"
                    value={editForm.reason || ''}
                    onChange={(e) => setEditForm({ ...editForm, reason: e.target.value || undefined })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea
                    className="textarea"
                    value={editForm.notes || ''}
                    onChange={(e) => setEditForm({ ...editForm, notes: e.target.value || undefined })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-control"
                    value={editForm.status || 'scheduled'}
                    onChange={(e) => setEditForm({ ...editForm, status: e.target.value as AppointmentStatus })}
                  >
                    {APPOINTMENT_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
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

      {toast && (
        <div className={`toast ${toast.includes('successfully') ? 'success' : 'error'}`}>
          {toast}
        </div>
      )}
    </div>
  )
}