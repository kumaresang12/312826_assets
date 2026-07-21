import React, { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { get_appointments, create_appointment, update_appointment, delete_appointment, get_patients, get_providers } from '../api-client'
import type { AppointmentResponse, AppointmentCreate, AppointmentUpdate, AppointmentListParams, PatientResponse, ProviderResponse } from '../types'
import { APPOINTMENT_TYPE_OPTIONS, APPOINTMENT_STATUS_OPTIONS } from '../types'

function AppointmentsPage() {
  const [appointments, setAppointments] = useState<AppointmentResponse[]>([])
  const [patients, setPatients] = useState<PatientResponse[]>([])
  const [providers, setProviders] = useState<ProviderResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [filters, setFilters] = useState<AppointmentListParams>({ page: 1, page_size: 20 })
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editingAppointment, setEditingAppointment] = useState<AppointmentResponse | null>(null)
  const [selectedStatuses, setSelectedStatuses] = useState<string[]>([])
  const [createForm, setCreateForm] = useState<AppointmentCreate>({
    patient_id: '',
    provider_id: '',
    appointment_date: '',
    appointment_time: '',
    appointment_type: 'consultation',
    duration_minutes: 30,
    notes: '',
    status: 'scheduled'
  })
  const [editForm, setEditForm] = useState<AppointmentUpdate | null>(null)

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const loadData = async () => {
    try {
      setLoading(true)
      setError(null)
      const [appointmentsRes, patientsRes, providersRes] = await Promise.all([
        get_appointments({ ...filters, status: selectedStatuses.length > 0 ? selectedStatuses : undefined }),
        get_patients({ page_size: 1000 }),
        get_providers({ page_size: 1000 })
      ])
      setAppointments(appointmentsRes.items)
      setPatients(patientsRes.items)
      setProviders(providersRes.items)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [filters, selectedStatuses])

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newAppointment = await create_appointment(createForm)
      setAppointments(prev => [newAppointment, ...prev])
      setShowCreateModal(false)
      setCreateForm({
        patient_id: '',
        provider_id: '',
        appointment_date: '',
        appointment_time: '',
        appointment_type: 'consultation',
        duration_minutes: 30,
        notes: '',
        status: 'scheduled'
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
      setShowEditModal(false)
      setEditingAppointment(null)
      setEditForm(null)
      setToast('Appointment updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleDelete = async (appointment: AppointmentResponse) => {
    if (!window.confirm('Are you sure you want to delete this appointment?')) return
    try {
      await delete_appointment(appointment.id)
      setAppointments(prev => prev.filter(a => a.id !== appointment.id))
      setToast('Appointment deleted successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleEdit = (appointment: AppointmentResponse) => {
    setEditingAppointment(appointment)
    setEditForm({
      appointment_date: appointment.appointment_date,
      appointment_time: appointment.appointment_time,
      appointment_type: appointment.appointment_type,
      duration_minutes: appointment.duration_minutes,
      notes: appointment.notes,
      status: appointment.status
    })
    setShowEditModal(true)
  }

  const handleStatusChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const status = e.target.value
    if (e.target.checked) {
      setSelectedStatuses(prev => [...prev, status])
    } else {
      setSelectedStatuses(prev => prev.filter(s => s !== status))
    }
  }

  const columns: Column<AppointmentResponse>[] = [
    { key: 'appointment_date', header: 'Date' },
    { key: 'appointment_time', header: 'Time' },
    { key: 'patient_name', header: 'Patient Name' },
    { key: 'provider_name', header: 'Provider Name' },
    {
      key: 'appointment_type',
      header: 'Type',
      render: (value) => String(value).replace('_', ' ')
    },
    {
      key: 'duration_minutes',
      header: 'Duration',
      render: (value) => `${value} min`
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => (
        <span className={`status-pill status-${value}`}>
          {String(value).replace('_', ' ')}
        </span>
      )
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="action-btn" onClick={() => handleEdit(row)}>
            Edit
          </button>
          <button className="action-btn" onClick={() => handleDelete(row)}>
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
        <button 
          className="btn btn-primary"
          onClick={() => setShowCreateModal(true)}
        >
          + Schedule Appointment
        </button>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Patient</label>
          <select
            className="form-select"
            value={filters.patient_id || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, patient_id: e.target.value || undefined, page: 1 }))}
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
          <label className="filter-label">Provider</label>
          <select
            className="form-select"
            value={filters.provider_id || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, provider_id: e.target.value || undefined, page: 1 }))}
          >
            <option value="">All Providers</option>
            {providers.map(provider => (
              <option key={provider.id} value={provider.id}>
                {provider.first_name} {provider.last_name}
              </option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Date From</label>
          <input
            type="date"
            className="form-input"
            value={filters.date_from || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, date_from: e.target.value || undefined, page: 1 }))}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Date To</label>
          <input
            type="date"
            className="form-input"
            value={filters.date_to || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, date_to: e.target.value || undefined, page: 1 }))}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '4px' }}>
            {APPOINTMENT_STATUS_OPTIONS.map(status => (
              <label key={status} style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.875rem' }}>
                <input
                  type="checkbox"
                  value={status}
                  checked={selectedStatuses.includes(status)}
                  onChange={handleStatusChange}
                />
                {status.replace('_', ' ')}
              </label>
            ))}
          </div>
        </div>
      </div>

      {error && (
        <div className="card">
          <div className="card-content" style={{ color: 'var(--danger-color)' }}>
            {error}
          </div>
        </div>
      )}

      <DataTable
        data={appointments}
        columns={columns}
        loading={loading}
        emptyMessage="No appointments scheduled"
      />

      <div className="pagination">
        <button
          onClick={() => setFilters(prev => ({ ...prev, page: Math.max(1, (prev.page || 1) - 1) }))}
          disabled={!filters.page || filters.page <= 1}
        >
          Previous
        </button>
        <span>Page {filters.page || 1}</span>
        <button
          onClick={() => setFilters(prev => ({ ...prev, page: (prev.page || 1) + 1 }))}
          disabled={appointments.length < (filters.page_size || 20)}
        >
          Next
        </button>
      </div>

      {showCreateModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Schedule Appointment</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Patient</label>
                  <select
                    className="form-select"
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
                  <label className="form-label required">Provider</label>
                  <select
                    className="form-select"
                    value={createForm.provider_id}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, provider_id: e.target.value }))}
                    required
                  >
                    <option value="">Select Provider</option>
                    {providers.map(provider => (
                      <option key={provider.id} value={provider.id}>
                        {provider.first_name} {provider.last_name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">Date</label>
                  <input
                    type="date"
                    className="form-input"
                    value={createForm.appointment_date}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, appointment_date: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label required">Time</label>
                  <input
                    type="time"
                    className="form-input"
                    value={createForm.appointment_time}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, appointment_time: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label required">Type</label>
                  <select
                    className="form-select"
                    value={createForm.appointment_type}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, appointment_type: e.target.value as any }))}
                    required
                  >
                    {APPOINTMENT_TYPE_OPTIONS.map(type => (
                      <option key={type} value={type}>{type.replace('_', ' ')}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Duration (minutes)</label>
                  <input
                    type="number"
                    className="form-input"
                    value={createForm.duration_minutes}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, duration_minutes: Number(e.target.value) }))}
                    min="15"
                    max="480"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea
                    className="form-textarea"
                    value={createForm.notes}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, notes: e.target.value }))}
                  />
                </div>
              </div>
              <div className="modal-footer">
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
      )}

      {showEditModal && editingAppointment && editForm && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Edit Appointment</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Date</label>
                  <input
                    type="date"
                    className="form-input"
                    value={editForm.appointment_date || ''}
                    onChange={(e) => setEditForm(prev => prev ? ({ ...prev, appointment_date: e.target.value }) : null)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Time</label>
                  <input
                    type="time"
                    className="form-input"
                    value={editForm.appointment_time || ''}
                    onChange={(e) => setEditForm(prev => prev ? ({ ...prev, appointment_time: e.target.value }) : null)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Type</label>
                  <select
                    className="form-select"
                    value={editForm.appointment_type || ''}
                    onChange={(e) => setEditForm(prev => prev ? ({ ...prev, appointment_type: e.target.value as any }) : null)}
                  >
                    {APPOINTMENT_TYPE_OPTIONS.map(type => (
                      <option key={type} value={type}>{type.replace('_', ' ')}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Duration (minutes)</label>
                  <input
                    type="number"
                    className="form-input"
                    value={editForm.duration_minutes || ''}
                    onChange={(e) => setEditForm(prev => prev ? ({ ...prev, duration_minutes: Number(e.target.value) }) : null)}
                    min="15"
                    max="480"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-select"
                    value={editForm.status || ''}
                    onChange={(e) => setEditForm(prev => prev ? ({ ...prev, status: e.target.value as any }) : null)}
                  >
                    {APPOINTMENT_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status.replace('_', ' ')}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea
                    className="form-textarea"
                    value={editForm.notes || ''}
                    onChange={(e) => setEditForm(prev => prev ? ({ ...prev, notes: e.target.value }) : null)}
                  />
                </div>
              </div>
              <div className="modal-footer">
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
      )}

      {toast && (
        <div className={`toast ${toast.includes('error') ? 'error' : ''}`}>
          {toast}
        </div>
      )}
    </div>
  )
}

export default AppointmentsPage