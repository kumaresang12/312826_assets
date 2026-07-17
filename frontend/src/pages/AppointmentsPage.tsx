import React, { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { get_appointments, create_appointment, update_appointment, delete_appointment, get_patients, get_doctors } from '../api-client'
import type { AppointmentResponse, AppointmentRequest, AppointmentListParams, PatientResponse, DoctorResponse } from '../types'
import { APPOINTMENT_STATUS_OPTIONS, APPOINTMENT_TYPE_OPTIONS } from '../types'

export default function AppointmentsPage() {
  const [appointments, setAppointments] = useState<AppointmentResponse[]>([])
  const [patients, setPatients] = useState<PatientResponse[]>([])
  const [doctors, setDoctors] = useState<DoctorResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showModal, setShowModal] = useState(false)
  const [editingAppointment, setEditingAppointment] = useState<AppointmentResponse | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [filters, setFilters] = useState<AppointmentListParams>({})
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [pageSize] = useState(20)

  const [form, setForm] = useState<AppointmentRequest>({
    patient_id: '',
    doctor_id: '',
    appointment_datetime: '',
    duration_minutes: 30,
    appointment_type: 'consultation',
    notes: '',
    status: 'scheduled'
  })

  useEffect(() => {
    loadData({ ...filters, page, page_size: pageSize })
    loadPatientsAndDoctors()
  }, [filters, page, pageSize])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const loadData = async (params: AppointmentListParams) => {
    try {
      setLoading(true)
      const response = await get_appointments(params)
      setAppointments(response.appointments)
      setTotal(response.total)
      setError(null)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadPatientsAndDoctors = async () => {
    try {
      const [patientsRes, doctorsRes] = await Promise.all([
        get_patients({ page_size: 1000 }),
        get_doctors({ page_size: 1000 })
      ])
      setPatients(patientsRes.patients)
      setDoctors(doctorsRes.doctors)
    } catch (err) {
      console.error('Failed to load patients/doctors:', err)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      if (editingAppointment) {
        const updated = await update_appointment(editingAppointment.id, form)
        setAppointments(appointments.map(a => a.id === updated.id ? updated : a))
        setToast('Appointment updated successfully')
      } else {
        const created = await create_appointment(form)
        setAppointments([...appointments, created])
        setToast('Appointment created successfully')
      }
      setShowModal(false)
      setEditingAppointment(null)
      resetForm()
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this appointment?')) return
    try {
      await delete_appointment(id)
      setAppointments(appointments.filter(a => a.id !== id))
      setToast('Appointment deleted successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleEdit = (appointment: AppointmentResponse) => {
    setEditingAppointment(appointment)
    setForm({
      patient_id: appointment.patient_id,
      doctor_id: appointment.doctor_id,
      appointment_datetime: appointment.appointment_datetime,
      duration_minutes: appointment.duration_minutes,
      appointment_type: appointment.appointment_type,
      notes: appointment.notes || '',
      status: appointment.status
    })
    setShowModal(true)
  }

  const handleStatusChange = async (appointment: AppointmentResponse, newStatus: string) => {
    try {
      const updated = await update_appointment(appointment.id, { 
        ...appointment, 
        status: newStatus as any 
      })
      setAppointments(appointments.map(a => a.id === updated.id ? updated : a))
      setToast('Status updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const resetForm = () => {
    setForm({
      patient_id: '',
      doctor_id: '',
      appointment_datetime: '',
      duration_minutes: 30,
      appointment_type: 'consultation',
      notes: '',
      status: 'scheduled'
    })
  }

  const openCreateModal = () => {
    setEditingAppointment(null)
    resetForm()
    setShowModal(true)
  }

  const formatDateTime = (datetime: string) => {
    return new Date(datetime).toLocaleString()
  }

  const columns: Column<AppointmentResponse>[] = [
    { 
      key: 'appointment_datetime', 
      header: 'Date & Time',
      render: (value) => formatDateTime(value as string)
    },
    { key: 'patient_name', header: 'Patient' },
    { key: 'doctor_name', header: 'Doctor' },
    {
      key: 'appointment_type',
      header: 'Type',
      render: (value) => (
        <span className={`status-pill type-${value}`}>
          {value}
        </span>
      )
    },
    { key: 'duration_minutes', header: 'Duration (min)' },
    {
      key: 'status',
      header: 'Status',
      render: (value, row) => (
        <select
          value={value as string}
          onChange={(e) => handleStatusChange(row, e.target.value)}
          className={`status-pill status-${value}`}
        >
          {APPOINTMENT_STATUS_OPTIONS.map(status => (
            <option key={status} value={status}>{status}</option>
          ))}
        </select>
      )
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions-cell">
          <button
            onClick={() => handleEdit(row)}
            className="icon-btn"
            title="Edit"
          >
            ✏️
          </button>
          <button
            onClick={() => handleDelete(row.id)}
            className="icon-btn delete"
            title="Delete"
          >
            🗑️
          </button>
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Appointments</h1>
        <button onClick={openCreateModal} className="btn btn-primary">
          + Add Appointment
        </button>
      </div>

      <div className="filters">
        <div className="form-group">
          <select
            value={filters.doctor_id || ''}
            onChange={(e) => setFilters({ ...filters, doctor_id: e.target.value || undefined })}
            className="form-select"
          >
            <option value="">All Doctors</option>
            {doctors.map(doctor => (
              <option key={doctor.id} value={doctor.id}>
                {doctor.first_name} {doctor.last_name}
              </option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <select
            value={filters.patient_id || ''}
            onChange={(e) => setFilters({ ...filters, patient_id: e.target.value || undefined })}
            className="form-select"
          >
            <option value="">All Patients</option>
            {patients.map(patient => (
              <option key={patient.id} value={patient.id}>
                {patient.first_name} {patient.last_name}
              </option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <select
            value={filters.status || ''}
            onChange={(e) => setFilters({ ...filters, status: e.target.value || undefined })}
            className="form-select"
          >
            <option value="">All Status</option>
            {APPOINTMENT_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <input
            type="date"
            placeholder="From date"
            value={filters.date_from || ''}
            onChange={(e) => setFilters({ ...filters, date_from: e.target.value || undefined })}
            className="form-input"
          />
        </div>
        <div className="form-group">
          <input
            type="date"
            placeholder="To date"
            value={filters.date_to || ''}
            onChange={(e) => setFilters({ ...filters, date_to: e.target.value || undefined })}
            className="form-input"
          />
        </div>
      </div>

      {error && <div className="error-message">{error}</div>}

      {loading ? (
        <div className="loading">Loading appointments...</div>
      ) : (
        <DataTable data={appointments} columns={columns} />
      )}

      {total > pageSize && (
        <div className="pagination">
          <button
            onClick={() => setPage(page - 1)}
            disabled={page === 1}
            className="btn btn-secondary btn-sm"
          >
            Previous
          </button>
          <span className="pagination-info">
            Page {page} of {Math.ceil(total / pageSize)} ({total} total)
          </span>
          <button
            onClick={() => setPage(page + 1)}
            disabled={page >= Math.ceil(total / pageSize)}
            className="btn btn-secondary btn-sm"
          >
            Next
          </button>
        </div>
      )}

      {showModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">
                {editingAppointment ? 'Edit Appointment' : 'Add Appointment'}
              </h2>
              <button
                onClick={() => setShowModal(false)}
                className="modal-close"
              >
                ×
              </button>
            </div>
            <form onSubmit={handleSubmit} className="modal-form">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Patient *</label>
                  <select
                    required
                    value={form.patient_id}
                    onChange={(e) => setForm({ ...form, patient_id: e.target.value })}
                    className="form-select"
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
                    required
                    value={form.doctor_id}
                    onChange={(e) => setForm({ ...form, doctor_id: e.target.value })}
                    className="form-select"
                  >
                    <option value="">Select Doctor</option>
                    {doctors.map(doctor => (
                      <option key={doctor.id} value={doctor.id}>
                        {doctor.first_name} {doctor.last_name} - {doctor.specialization}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Date & Time *</label>
                  <input
                    type="datetime-local"
                    required
                    value={form.appointment_datetime}
                    onChange={(e) => setForm({ ...form, appointment_datetime: e.target.value })}
                    className="form-input"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Duration (minutes) *</label>
                  <input
                    type="number"
                    min="15"
                    max="180"
                    required
                    value={form.duration_minutes}
                    onChange={(e) => setForm({ ...form, duration_minutes: Number(e.target.value) })}
                    className="form-input"
                  />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Appointment Type *</label>
                  <select
                    required
                    value={form.appointment_type}
                    onChange={(e) => setForm({ ...form, appointment_type: e.target.value as any })}
                    className="form-select"
                  >
                    {APPOINTMENT_TYPE_OPTIONS.map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    value={form.status || 'scheduled'}
                    onChange={(e) => setForm({ ...form, status: e.target.value as any })}
                    className="form-select"
                  >
                    {APPOINTMENT_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea
                  value={form.notes || ''}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  className="form-textarea"
                  rows={3}
                />
              </div>
              <div className="modal-actions">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="btn btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingAppointment ? 'Update' : 'Create'} Appointment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">
          {toast}
        </div>
      )}
    </div>
  )
}