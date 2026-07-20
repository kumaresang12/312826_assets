import React, { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { get_appointments, create_appointment, update_appointment, delete_appointment, get_patients } from '../api-client'
import type { AppointmentResponse, AppointmentRequest, AppointmentsListParams, PatientResponse } from '../types'
import { APPOINTMENT_TYPE_OPTIONS, APPOINTMENT_STATUS_OPTIONS } from '../types'

export default function AppointmentsPage() {
  const [appointments, setAppointments] = useState<AppointmentResponse[]>([])
  const [patients, setPatients] = useState<PatientResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filters, setFilters] = useState<AppointmentsListParams>({})
  const [showModal, setShowModal] = useState(false)
  const [editingAppointment, setEditingAppointment] = useState<AppointmentResponse | null>(null)
  const [form, setForm] = useState<AppointmentRequest>({
    patient_id: '',
    doctor_name: '',
    appointment_date: '',
    appointment_time: '',
    type: 'consultation',
    notes: '',
    status: 'scheduled'
  })
  const [pagination, setPagination] = useState({ total: 0, page: 1, page_size: 20 })
  const [toast, setToast] = useState<string | null>(null)
  const [patientSearch, setPatientSearch] = useState('')
  const [showPatientDropdown, setShowPatientDropdown] = useState(false)

  useEffect(() => {
    loadAppointments()
    loadPatients()
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const loadAppointments = async () => {
    try {
      setLoading(true)
      const response = await get_appointments(filters)
      setAppointments(response.appointments)
      setPagination({ total: response.total, page: response.page, page_size: response.page_size })
      setError(null)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadPatients = async () => {
    try {
      const response = await get_patients({ page_size: 100 })
      setPatients(response.patients)
    } catch (err) {
      console.error('Failed to load patients:', err)
    }
  }

  const getPatientName = (patientId: string) => {
    const patient = patients.find(p => p.id === patientId)
    return patient ? `${patient.first_name} ${patient.last_name}` : 'Unknown Patient'
  }

  const filteredPatients = patients.filter(p => 
    `${p.first_name} ${p.last_name}`.toLowerCase().includes(patientSearch.toLowerCase())
  )

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      if (editingAppointment) {
        await update_appointment(editingAppointment.id, form)
        setToast('Appointment updated successfully')
      } else {
        await create_appointment(form)
        setToast('Appointment created successfully')
      }
      setShowModal(false)
      setEditingAppointment(null)
      loadAppointments()
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleEdit = (appointment: AppointmentResponse) => {
    setEditingAppointment(appointment)
    setForm({
      patient_id: appointment.patient_id,
      doctor_name: appointment.doctor_name,
      appointment_date: appointment.appointment_date,
      appointment_time: appointment.appointment_time,
      type: appointment.type,
      notes: appointment.notes || '',
      status: appointment.status
    })
    const patient = patients.find(p => p.id === appointment.patient_id)
    setPatientSearch(patient ? `${patient.first_name} ${patient.last_name}` : '')
    setShowModal(true)
  }

  const handleDelete = async (id: string) => {
    if (window.confirm('Are you sure you want to delete this appointment?')) {
      try {
        await delete_appointment(id)
        setToast('Appointment deleted successfully')
        loadAppointments()
      } catch (err) {
        setToast((err as Error).message)
      }
    }
  }

  const openCreateModal = () => {
    setEditingAppointment(null)
    setForm({
      patient_id: '',
      doctor_name: '',
      appointment_date: '',
      appointment_time: '',
      type: 'consultation',
      notes: '',
      status: 'scheduled'
    })
    setPatientSearch('')
    setShowModal(true)
  }

  const selectPatient = (patient: PatientResponse) => {
    setForm({ ...form, patient_id: patient.id })
    setPatientSearch(`${patient.first_name} ${patient.last_name}`)
    setShowPatientDropdown(false)
  }

  const columns: Column<AppointmentResponse>[] = [
    { 
      key: 'patient_id', 
      header: 'Patient',
      render: (value) => getPatientName(String(value))
    },
    { key: 'doctor_name', header: 'Doctor' },
    { key: 'appointment_date', header: 'Date' },
    { key: 'appointment_time', header: 'Time' },
    { key: 'type', header: 'Type' },
    { 
      key: 'status', 
      header: 'Status',
      render: (value) => (
        <span className={`status-pill status-${value}`}>
          {String(value)}
        </span>
      )
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions-cell">
          <button 
            className="btn btn-sm btn-primary" 
            onClick={() => handleEdit(row)}
          >
            Edit
          </button>
          <button 
            className="btn btn-sm btn-danger" 
            onClick={() => handleDelete(row.id)}
          >
            Delete
          </button>
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Appointments</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>
          + Add Appointment
        </button>
      </div>

      <div className="filters-section">
        <div className="filters-grid">
          <div className="form-group">
            <label className="form-label">Doctor Name</label>
            <input
              type="text"
              className="form-input"
              placeholder="Search by doctor..."
              onChange={(e) => setFilters({ ...filters, doctor_id: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Status</label>
            <select
              className="form-select"
              onChange={(e) => setFilters({ ...filters, status: e.target.value as any })}
            >
              <option value="">All Statuses</option>
              {APPOINTMENT_STATUS_OPTIONS.map(status => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Date From</label>
            <input
              type="date"
              className="form-input"
              onChange={(e) => setFilters({ ...filters, date_from: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Date To</label>
            <input
              type="date"
              className="form-input"
              onChange={(e) => setFilters({ ...filters, date_to: e.target.value })}
            />
          </div>
        </div>
      </div>

      {error && <div className="error-message">{error}</div>}

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Appointment Schedule</h2>
        </div>
        <div className="card-body">
          <DataTable
            data={appointments}
            columns={columns}
            loading={loading}
            emptyMessage="No appointments found. Schedule a new appointment to get started."
          />
          
          {appointments.length > 0 && (
            <div className="pagination">
              <button 
                className="btn btn-secondary" 
                disabled={pagination.page <= 1}
                onClick={() => setFilters({ ...filters, page: pagination.page - 1 })}
              >
                Previous
              </button>
              <span className="pagination-info">
                Page {pagination.page} of {Math.ceil(pagination.total / pagination.page_size)}
              </span>
              <button 
                className="btn btn-secondary"
                disabled={pagination.page >= Math.ceil(pagination.total / pagination.page_size)}
                onClick={() => setFilters({ ...filters, page: pagination.page + 1 })}
              >
                Next
              </button>
            </div>
          )}
        </div>
      </div>

      {showModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">
                {editingAppointment ? 'Edit Appointment' : 'Schedule New Appointment'}
              </h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>
                ×
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Patient *</label>
                    <div className="search-dropdown">
                      <input
                        type="text"
                        className="form-input"
                        placeholder="Search patient..."
                        value={patientSearch}
                        onChange={(e) => setPatientSearch(e.target.value)}
                        onFocus={() => setShowPatientDropdown(true)}
                        required
                      />
                      {showPatientDropdown && filteredPatients.length > 0 && (
                        <div className="search-results">
                          {filteredPatients.slice(0, 5).map(patient => (
                            <div
                              key={patient.id}
                              className="search-result"
                              onClick={() => selectPatient(patient)}
                            >
                              {patient.first_name} {patient.last_name} - {patient.email}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Doctor Name *</label>
                    <input
                      type="text"
                      className="form-input"
                      required
                      value={form.doctor_name}
                      onChange={(e) => setForm({ ...form, doctor_name: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Date *</label>
                    <input
                      type="date"
                      className="form-input"
                      required
                      value={form.appointment_date}
                      onChange={(e) => setForm({ ...form, appointment_date: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Time *</label>
                    <input
                      type="time"
                      className="form-input"
                      required
                      value={form.appointment_time}
                      onChange={(e) => setForm({ ...form, appointment_time: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Type *</label>
                    <select
                      className="form-select"
                      required
                      value={form.type}
                      onChange={(e) => setForm({ ...form, type: e.target.value as any })}
                    >
                      {APPOINTMENT_TYPE_OPTIONS.map(type => (
                        <option key={type} value={type}>{type}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select
                      className="form-select"
                      value={form.status}
                      onChange={(e) => setForm({ ...form, status: e.target.value as any })}
                    >
                      {APPOINTMENT_STATUS_OPTIONS.map(status => (
                        <option key={status} value={status}>{status}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group" style={{ gridColumn: 'span 2' }}>
                    <label className="form-label">Notes</label>
                    <textarea
                      className="form-textarea"
                      value={form.notes}
                      onChange={(e) => setForm({ ...form, notes: e.target.value })}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingAppointment ? 'Update' : 'Schedule'} Appointment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('successfully') ? 'toast-success' : 'toast-error'}`}>
          {toast}
        </div>
      )}
    </div>
  )
}