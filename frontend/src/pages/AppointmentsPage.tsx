import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import DataTable, { Column } from '../components/DataTable'
import { get_appointments, create_appointment, update_appointment, get_doctors, get_patients } from '../api-client'
import type { AppointmentResponse, AppointmentRequest, AppointmentListParams, DoctorResponse, PatientResponse } from '../types'
import { APPOINTMENT_TYPE_OPTIONS, APPOINTMENT_STATUS_OPTIONS } from '../types'

export default function AppointmentsPage() {
  const navigate = useNavigate()
  const [appointments, setAppointments] = useState<AppointmentResponse[]>([])
  const [doctors, setDoctors] = useState<DoctorResponse[]>([])
  const [patients, setPatients] = useState<PatientResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [filters, setFilters] = useState<AppointmentListParams>({})
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [editingAppointment, setEditingAppointment] = useState<AppointmentResponse | null>(null)
  const [form, setForm] = useState<AppointmentRequest>({
    patient_id: '',
    doctor_id: '',
    appointment_date: '',
    appointment_time: '',
    appointment_type: 'consultation',
    duration_minutes: 30,
    status: 'scheduled'
  })

  const loadData = async (params: AppointmentListParams = {}) => {
    try {
      setError(null)
      const [appointmentsData, doctorsData, patientsData] = await Promise.all([
        get_appointments(params),
        get_doctors(),
        get_patients({ page_size: 1000 })
      ])
      setAppointments(appointmentsData.appointments)
      setDoctors(doctorsData.doctors)
      setPatients(patientsData.patients)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData(filters)
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleFilterChange = (key: keyof AppointmentListParams, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value || undefined }))
  }

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newAppointment = await create_appointment(form)
      setAppointments(prev => [newAppointment, ...prev])
      setShowCreateModal(false)
      setForm({
        patient_id: '',
        doctor_id: '',
        appointment_date: '',
        appointment_time: '',
        appointment_type: 'consultation',
        duration_minutes: 30,
        status: 'scheduled'
      })
      setToast('Appointment created successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingAppointment) return
    try {
      const updated = await update_appointment(editingAppointment.id, form)
      setAppointments(prev => prev.map(a => a.id === updated.id ? updated : a))
      setEditingAppointment(null)
      setToast('Appointment updated successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const handleStatusChange = async (appointment: AppointmentResponse, newStatus: typeof APPOINTMENT_STATUS_OPTIONS[number]) => {
    try {
      const updated = await update_appointment(appointment.id, { ...appointment, status: newStatus })
      setAppointments(prev => prev.map(a => a.id === updated.id ? updated : a))
      setToast('Status updated successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const openEditModal = (appointment: AppointmentResponse) => {
    setEditingAppointment(appointment)
    setForm({ ...appointment })
  }

  const columns: Column<AppointmentResponse>[] = [
    { key: 'appointment_date', header: 'Date' },
    { key: 'appointment_time', header: 'Time' },
    { key: 'patient_name', header: 'Patient' },
    { key: 'doctor_name', header: 'Doctor' },
    { key: 'appointment_type', header: 'Type' },
    { 
      key: 'status', 
      header: 'Status',
      render: (value, row) => (
        <div className="dropdown">
          <span className={`status-pill status-${value}`}>{String(value).replace('_', ' ')}</span>
          <div className="dropdown-menu">
            {APPOINTMENT_STATUS_OPTIONS.map(status => (
              <button 
                key={status}
                className="dropdown-item"
                onClick={(e) => {
                  e.stopPropagation()
                  handleStatusChange(row, status)
                }}
              >
                {status.replace('_', ' ')}
              </button>
            ))}
          </div>
        </div>
      )
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <button 
          className="btn btn-sm btn-secondary"
          onClick={(e) => {
            e.stopPropagation()
            openEditModal(row)
          }}
        >
          Edit
        </button>
      )
    }
  ]

  if (loading) return <div className="loading">Loading appointments...</div>

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Appointments</h1>
        <p className="page-subtitle">Manage appointment scheduling</p>
      </div>

      {error && <div className="error">{error}</div>}

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Appointment List</h2>
          <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
            + Add Appointment
          </button>
        </div>
        <div className="card-content">
          <div className="filters">
            <div className="filter-group">
              <label className="filter-label">From Date</label>
              <input 
                type="date"
                className="input"
                value={filters.date_from || ''}
                onChange={(e) => handleFilterChange('date_from', e.target.value)}
              />
            </div>
            <div className="filter-group">
              <label className="filter-label">To Date</label>
              <input 
                type="date"
                className="input"
                value={filters.date_to || ''}
                onChange={(e) => handleFilterChange('date_to', e.target.value)}
              />
            </div>
            <div className="filter-group">
              <label className="filter-label">Doctor</label>
              <select 
                className="select"
                value={filters.doctor_id || ''}
                onChange={(e) => handleFilterChange('doctor_id', e.target.value)}
              >
                <option value="">All Doctors</option>
                {doctors.map(d => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </select>
            </div>
            <div className="filter-group">
              <label className="filter-label">Status</label>
              <select 
                className="select"
                value={filters.status || ''}
                onChange={(e) => handleFilterChange('status', e.target.value)}
              >
                <option value="">All</option>
                {APPOINTMENT_STATUS_OPTIONS.map(s => (
                  <option key={s} value={s}>{s.replace('_', ' ')}</option>
                ))}
              </select>
            </div>
          </div>

          {appointments.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">📅</div>
              <h3 className="empty-state-title">No appointments scheduled</h3>
              <p className="empty-state-text">Schedule your first appointment</p>
              <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
                Add Appointment
              </button>
            </div>
          ) : (
            <DataTable 
              data={appointments} 
              columns={columns}
              onRowClick={(row) => navigate(`/appointments/${row.id}`)}
            />
          )}
        </div>
      </div>

      {(showCreateModal || editingAppointment) && (
        <div className="modal-overlay" onClick={() => {
          setShowCreateModal(false)
          setEditingAppointment(null)
        }}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">
                {editingAppointment ? 'Edit Appointment' : 'Schedule New Appointment'}
              </h3>
              <button 
                className="modal-close"
                onClick={() => {
                  setShowCreateModal(false)
                  setEditingAppointment(null)
                }}
              >
                ×
              </button>
            </div>
            <div className="modal-content">
              <form onSubmit={editingAppointment ? handleEditSubmit : handleCreateSubmit}>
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
                  <button 
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => {
                      setShowCreateModal(false)
                      setEditingAppointment(null)
                    }}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary">
                    {editingAppointment ? 'Update' : 'Schedule'} Appointment
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">{toast}</div>
      )}
    </div>
  )
}