import { useState, useEffect } from 'react'
import { get_patient_appointments, cancel_appointment, create_appointment, get_doctors } from '../api-client'
import type { AppointmentListResponse, AppointmentListParams, AppointmentCreateRequest, DoctorListResponse } from '../types'
import { APPOINTMENT_STATUS_OPTIONS, APPOINTMENT_TYPE_OPTIONS } from '../types'
import DataTable, { Column } from '../components/DataTable'

export default function AppointmentsPage() {
  const [appointments, setAppointments] = useState<AppointmentListResponse | null>(null)
  const [doctors, setDoctors] = useState<DoctorListResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState<AppointmentListParams>({})
  const [bookModalOpen, setBookModalOpen] = useState(false)
  const [form, setForm] = useState<AppointmentCreateRequest>({
    doctor_id: '',
    appointment_date: '',
    start_time: '',
    appointment_type: 'CONSULTATION'
  })
  const [toast, setToast] = useState<string | null>(null)
  const [cancelling, setCancelling] = useState<string | null>(null)

  useEffect(() => {
    loadAppointments()
  }, [filters])

  useEffect(() => {
    const loadDoctors = async () => {
      try {
        const data = await get_doctors()
        setDoctors(data)
      } catch (err) {
        setToast((err as Error).message)
      }
    }
    loadDoctors()
  }, [])

  const loadAppointments = async () => {
    setLoading(true)
    try {
      const data = await get_patient_appointments(filters)
      setAppointments(data)
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleCancel = async (id: string) => {
    if (!window.confirm('Are you sure you want to cancel this appointment?')) return
    setCancelling(id)
    try {
      await cancel_appointment(id)
      setToast('Appointment cancelled successfully')
      loadAppointments()
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setCancelling(null)
    }
  }

  const handleBookAppointment = async () => {
    try {
      await create_appointment(form)
      setBookModalOpen(false)
      setForm({
        doctor_id: '',
        appointment_date: '',
        start_time: '',
        appointment_type: 'CONSULTATION'
      })
      setToast('Appointment booked successfully')
      loadAppointments()
    } catch (err) {
      setToast((err as Error).message)
    }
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

  const columns: Column<any>[] = [
    { key: 'appointment_date', header: 'Date', render: (value) => new Date(value).toLocaleDateString() },
    { key: 'start_time', header: 'Time' },
    { key: 'doctor', header: 'Doctor', render: (_, row) => `${row.doctor.first_name} ${row.doctor.last_name}` },
    { key: 'appointment_type', header: 'Type' },
    { key: 'status', header: 'Status', render: (value) => <span className={getStatusClassName(String(value))}>{value}</span> },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          {row.status !== 'CANCELLED' && row.status !== 'COMPLETED' && (
            <button
              className="btn btn-danger"
              onClick={() => handleCancel(row.id)}
              disabled={cancelling === row.id}
            >
              {cancelling === row.id ? 'Cancelling...' : 'Cancel'}
            </button>
          )}
        </div>
      )
    }
  ]

  return (
    <>
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">My Appointments</h2>
          <button className="btn btn-primary" onClick={() => setBookModalOpen(true)}>
            + Book Appointment
          </button>
        </div>

        <div className="filters">
          <div className="filter-group">
            <label className="filter-label">Status</label>
            <select
              className="select"
              value={filters.status || ''}
              onChange={(e) => setFilters({ ...filters, status: e.target.value as any })}
            >
              <option value="">All Statuses</option>
              {APPOINTMENT_STATUS_OPTIONS.map(status => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </div>
          <button className="btn btn-outline" onClick={loadAppointments}>
            Refresh
          </button>
        </div>

        <DataTable
          data={appointments?.data || []}
          columns={columns}
          loading={loading}
          emptyMessage="No appointments found."
        />
      </div>

      {/* Book Appointment Modal */}
      {bookModalOpen && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Book Appointment</h3>
              <button className="close-btn" onClick={() => setBookModalOpen(false)}>×</button>
            </div>
            <div className="form-group">
              <label className="form-label">Doctor *</label>
              <select
                className="form-input"
                value={form.doctor_id}
                onChange={(e) => setForm({ ...form, doctor_id: e.target.value })}
                required
              >
                <option value="">Select Doctor</option>
                {doctors?.data.map(doctor => (
                  <option key={doctor.id} value={doctor.id}>
                    {doctor.first_name} {doctor.last_name} - {doctor.specialization}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Date *</label>
              <input
                type="date"
                className="form-input"
                value={form.appointment_date}
                onChange={(e) => setForm({ ...form, appointment_date: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Start Time *</label>
              <input
                type="time"
                className="form-input"
                value={form.start_time}
                onChange={(e) => setForm({ ...form, start_time: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Type *</label>
              <select
                className="form-input"
                value={form.appointment_type}
                onChange={(e) => setForm({ ...form, appointment_type: e.target.value as any })}
                required
              >
                {APPOINTMENT_TYPE_OPTIONS.map(type => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Notes</label>
              <textarea
                className="form-input"
                value={form.notes || ''}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                rows={3}
              />
            </div>
            <div className="form-actions">
              <button className="btn btn-outline" onClick={() => setBookModalOpen(false)}>
                Cancel
              </button>
              <button className="btn btn-primary" onClick={handleBookAppointment}>
                Book Appointment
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