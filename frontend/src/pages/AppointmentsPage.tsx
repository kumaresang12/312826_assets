import React, { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { get_appointments, create_appointment, update_appointment } from '../api-client'
import type { AppointmentResponse, AppointmentRequest, AppointmentListParams } from '../types'
import { APPOINTMENT_STATUS_OPTIONS, APPOINTMENT_TYPE_OPTIONS } from '../types'

export default function AppointmentsPage() {
  const [appointments, setAppointments] = useState<AppointmentResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filters, setFilters] = useState<AppointmentListParams>({})
  const [showModal, setShowModal] = useState(false)
  const [editingAppointment, setEditingAppointment] = useState<AppointmentResponse | null>(null)
  const [form, setForm] = useState<AppointmentRequest>({
    patient_id: '',
    doctor_id: '',
    appointment_datetime: '',
    duration_minutes: 30,
    appointment_type: 'consultation',
    notes: '',
    status: 'scheduled'
  })
  const [submitting, setSubmitting] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

  const loadAppointments = async (params: AppointmentListParams = {}) => {
    try {
      setLoading(true)
      setError(null)
      const response = await get_appointments(params)
      setAppointments(response.data)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadAppointments(filters)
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      if (editingAppointment) {
        const updated = await update_appointment(editingAppointment.id, form)
        setAppointments(prev => prev.map(a => a.id === updated.id ? updated : a))
        setToast('Appointment updated successfully')
      } else {
        const created = await create_appointment(form)
        setAppointments(prev => [created, ...prev])
        setToast('Appointment created successfully')
      }
      setShowModal(false)
      setEditingAppointment(null)
      setForm({
        patient_id: '',
        doctor_id: '',
        appointment_datetime: '',
        duration_minutes: 30,
        appointment_type: 'consultation',
        notes: '',
        status: 'scheduled'
      })
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setSubmitting(false)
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
        patient_id: appointment.patient_id,
        doctor_id: appointment.doctor_id,
        appointment_datetime: appointment.appointment_datetime,
        duration_minutes: appointment.duration_minutes,
        appointment_type: appointment.appointment_type,
        notes: appointment.notes,
        status: newStatus as any
      })
      setAppointments(prev => prev.map(a => a.id === updated.id ? updated : a))
      setToast('Status updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const columns: Column<AppointmentResponse>[] = [
    {
      key: 'appointment_datetime',
      header: 'Date & Time',
      render: (value) => new Date(String(value)).toLocaleString()
    },
    { key: 'patient_name', header: 'Patient Name' },
    { key: 'doctor_name', header: 'Doctor Name' },
    {
      key: 'appointment_type',
      header: 'Type',
      render: (value) => String(value).replace('_', ' ').charAt(0).toUpperCase() + String(value).slice(1)
    },
    {
      key: 'duration_minutes',
      header: 'Duration',
      render: (value) => `${value} min`
    },
    {
      key: 'status',
      header: 'Status',
      render: (value, row) => (
        <select
          value={String(value)}
          onChange={(e) => handleStatusChange(row, e.target.value)}
          className={`status-pill status-${value}`}
        >
          {APPOINTMENT_STATUS_OPTIONS.map(status => (
            <option key={status} value={status}>{status.replace('_', ' ')}</option>
          ))}
        </select>
      )
    },
    { key: 'notes', header: 'Notes' },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <button onClick={() => handleEdit(row)} className="btn btn-sm btn-secondary">
          Edit
        </button>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Appointments</h1>
        <button onClick={() => setShowModal(true)} className="btn btn-primary">
          + Schedule Appointment
        </button>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Doctor ID</label>
          <input
            type="text"
            className="input"
            placeholder="Doctor ID"
            value={filters.doctor_id || ''}
            onChange={(e) => handleFilterChange('doctor_id', e.target.value)}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Patient ID</label>
          <input
            type="text"
            className="input"
            placeholder="Patient ID"
            value={filters.patient_id || ''}
            onChange={(e) => handleFilterChange('patient_id', e.target.value)}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Date From</label>
          <input
            type="date"
            className="input"
            value={filters.date_from || ''}
            onChange={(e) => handleFilterChange('date_from', e.target.value)}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Date To</label>
          <input
            type="date"
            className="input"
            value={filters.date_to || ''}
            onChange={(e) => handleFilterChange('date_to', e.target.value)}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="select"
            value={filters.status || ''}
            onChange={(e) => handleFilterChange('status', e.target.value)}
          >
            <option value="">All</option>
            {APPOINTMENT_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status.replace('_', ' ')}</option>
            ))}
          </select>
        </div>
      </div>

      <DataTable
        data={appointments}
        columns={columns}
        loading={loading}
        error={error}
        emptyMessage="No appointments found"
      />

      {showModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">
                {editingAppointment ? 'Edit Appointment' : 'Schedule New Appointment'}
              </h2>
              <button onClick={() => setShowModal(false)} className="modal-close">×</button>
            </div>
            <div className="modal-body">
              <form onSubmit={handleSubmit}>
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label required">Patient ID</label>
                    <input
                      type="text"
                      className="input"
                      required
                      value={form.patient_id}
                      onChange={(e) => setForm(prev => ({ ...prev, patient_id: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Doctor ID</label>
                    <input
                      type="text"
                      className="input"
                      required
                      value={form.doctor_id}
                      onChange={(e) => setForm(prev => ({ ...prev, doctor_id: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Date & Time</label>
                    <input
                      type="datetime-local"
                      className="input"
                      required
                      value={form.appointment_datetime}
                      onChange={(e) => setForm(prev => ({ ...prev, appointment_datetime: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Duration (minutes)</label>
                    <input
                      type="number"
                      className="input"
                      required
                      min="15"
                      max="480"
                      value={form.duration_minutes}
                      onChange={(e) => setForm(prev => ({ ...prev, duration_minutes: Number(e.target.value) }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Type</label>
                    <select
                      className="select"
                      required
                      value={form.appointment_type}
                      onChange={(e) => setForm(prev => ({ ...prev, appointment_type: e.target.value as any }))}
                    >
                      {APPOINTMENT_TYPE_OPTIONS.map(type => (
                        <option key={type} value={type}>{type.replace('_', ' ')}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select
                      className="select"
                      value={form.status}
                      onChange={(e) => setForm(prev => ({ ...prev, status: e.target.value as any }))}
                    >
                      {APPOINTMENT_STATUS_OPTIONS.map(status => (
                        <option key={status} value={status}>{status.replace('_', ' ')}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                    <label className="form-label">Notes</label>
                    <textarea
                      className="textarea"
                      value={form.notes}
                      onChange={(e) => setForm(prev => ({ ...prev, notes: e.target.value }))}
                    />
                  </div>
                </div>
                <div className="form-actions">
                  <button type="button" onClick={() => setShowModal(false)} className="btn btn-secondary">
                    Cancel
                  </button>
                  <button type="submit" disabled={submitting} className="btn btn-primary">
                    {submitting ? 'Saving...' : editingAppointment ? 'Update' : 'Create'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('success') ? 'success' : 'error'}`}>
          {toast}
        </div>
      )}
    </div>
  )
}