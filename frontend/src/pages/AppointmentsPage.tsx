import { useState, useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import DataTable from '../components/DataTable'
import type { AppointmentResponse, AppointmentRequest, AppointmentListParams, PatientResponse } from '../types'
import { APPOINTMENT_TYPE_OPTIONS, APPOINTMENT_STATUS_OPTIONS } from '../types'
import { get_appointments, create_appointment, update_appointment, delete_appointment, get_patients } from '../api-client'

export default function AppointmentsPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [appointments, setAppointments] = useState<AppointmentResponse[]>([])
  const [patients, setPatients] = useState<PatientResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editingAppointment, setEditingAppointment] = useState<AppointmentResponse | null>(null)
  const [filters, setFilters] = useState<AppointmentListParams>({
    patient_id: searchParams.get('patient_id') || undefined,
    status: []
  })
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 })

  const [createForm, setCreateForm] = useState<AppointmentRequest>({
    patient_id: '',
    appointment_datetime: '',
    appointment_type: 'consultation',
    provider_name: '',
    department: '',
    reason: '',
    notes: '',
    status: 'scheduled'
  })

  const [editForm, setEditForm] = useState<AppointmentRequest | null>(null)

  const loadAppointments = async (params: AppointmentListParams = {}) => {
    setLoading(true)
    setError(null)
    try {
      const response = await get_appointments(params)
      setAppointments(response.items)
      setPagination({
        page: response.page,
        pages: response.pages,
        total: response.total
      })
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadPatients = async () => {
    try {
      const response = await get_patients({ page_size: 100 })
      setPatients(response.items)
    } catch (err) {
      console.error('Failed to load patients:', err)
    }
  }

  useEffect(() => {
    loadPatients()
  }, [])

  useEffect(() => {
    loadAppointments(filters)
  }, [filters])

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newAppointment = await create_appointment(createForm)
      setAppointments(prev => [newAppointment, ...prev])
      setShowCreateModal(false)
      setCreateForm({
        patient_id: '',
        appointment_datetime: '',
        appointment_type: 'consultation',
        provider_name: '',
        department: '',
        reason: '',
        notes: '',
        status: 'scheduled'
      })
      setToast('Appointment created successfully')
      setTimeout(() => setToast(null), 3000)
    } catch (err) {
      setToast((err as Error).message)
      setTimeout(() => setToast(null), 3000)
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
      setTimeout(() => setToast(null), 3000)
    } catch (err) {
      setToast((err as Error).message)
      setTimeout(() => setToast(null), 3000)
    }
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this appointment?')) return
    
    try {
      await delete_appointment(id)
      setAppointments(prev => prev.filter(a => a.id !== id))
      setToast('Appointment deleted successfully')
      setTimeout(() => setToast(null), 3000)
    } catch (err) {
      setToast((err as Error).message)
      setTimeout(() => setToast(null), 3000)
    }
  }

  const handleEdit = (appointment: AppointmentResponse) => {
    setEditingAppointment(appointment)
    setEditForm({
      patient_id: appointment.patient_id,
      appointment_datetime: appointment.appointment_datetime,
      appointment_type: appointment.appointment_type,
      provider_name: appointment.provider_name,
      department: appointment.department || '',
      reason: appointment.reason || '',
      notes: appointment.notes || '',
      status: appointment.status
    })
    setShowEditModal(true)
  }

  const getStatusPill = (status: string) => {
    const className = `pill pill-${status.replace('_', '-')}`
    return <span className={className}>{status.charAt(0).toUpperCase() + status.slice(1).replace('_', ' ')}</span>
  }

  const handleStatusFilterChange = (status: string, checked: boolean) => {
    setFilters(prev => ({
      ...prev,
      status: checked 
        ? [...(prev.status || []), status as any]
        : (prev.status || []).filter(s => s !== status)
    }))
  }

  const columns = [
    {
      key: 'patient_name' as keyof AppointmentResponse,
      header: 'Patient'
    },
    {
      key: 'appointment_datetime' as keyof AppointmentResponse,
      header: 'Date/Time',
      render: (value: AppointmentResponse[keyof AppointmentResponse]) => 
        new Date(String(value)).toLocaleString()
    },
    {
      key: 'appointment_type' as keyof AppointmentResponse,
      header: 'Type',
      render: (value: AppointmentResponse[keyof AppointmentResponse]) =>
        String(value).charAt(0).toUpperCase() + String(value).slice(1).replace('_', ' ')
    },
    {
      key: 'provider_name' as keyof AppointmentResponse,
      header: 'Provider'
    },
    {
      key: 'department' as keyof AppointmentResponse,
      header: 'Department'
    },
    {
      key: 'status' as keyof AppointmentResponse,
      header: 'Status',
      render: (value: AppointmentResponse[keyof AppointmentResponse]) => getStatusPill(String(value))
    },
    {
      key: 'reason' as keyof AppointmentResponse,
      header: 'Reason',
      render: (value: AppointmentResponse[keyof AppointmentResponse]) => {
        const reason = String(value || '')
        return reason.length > 50 ? reason.substring(0, 50) + '...' : reason
      }
    },
    {
      key: 'id' as keyof AppointmentResponse,
      header: 'Actions',
      render: (value: AppointmentResponse[keyof AppointmentResponse], row: AppointmentResponse) => (
        <div className="actions">
          <button 
            className="btn btn-secondary" 
            onClick={() => navigate(`/appointments/${row.id}`)}
          >
            View Details
          </button>
          <button 
            className="icon-btn" 
            onClick={() => handleEdit(row)}
            title="Edit"
          >
            ✏️
          </button>
          <button 
            className="icon-btn" 
            onClick={() => handleDelete(row.id)}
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
        <button 
          className="btn btn-primary" 
          onClick={() => setShowCreateModal(true)}
        >
          + Add Appointment
        </button>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Patient</label>
          <select
            className="select"
            value={filters.patient_id || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, patient_id: e.target.value || undefined }))}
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
          <label className="filter-label">Date From</label>
          <input
            type="date"
            className="input"
            value={filters.date_from || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, date_from: e.target.value || undefined }))}
          />
        </div>
        
        <div className="filter-group">
          <label className="filter-label">Date To</label>
          <input
            type="date"
            className="input"
            value={filters.date_to || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, date_to: e.target.value || undefined }))}
          />
        </div>
        
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <div className="checkbox-group">
            {APPOINTMENT_STATUS_OPTIONS.map(status => (
              <div key={status} className="checkbox-item">
                <input
                  type="checkbox"
                  id={`status-${status}`}
                  className="form-checkbox"
                  checked={(filters.status || []).includes(status)}
                  onChange={(e) => handleStatusFilterChange(status, e.target.checked)}
                />
                <label htmlFor={`status-${status}`}>
                  {status.charAt(0).toUpperCase() + status.slice(1).replace('_', ' ')}
                </label>
              </div>
            ))}
          </div>
        </div>
      </div>

      {error && <div className="error">Error: {error}</div>}

      <DataTable
        data={appointments}
        columns={columns}
        loading={loading}
        emptyMessage="No appointments found"
      />

      {pagination.pages > 1 && (
        <div className="pagination">
          <button 
            className="btn btn-secondary" 
            disabled={pagination.page === 1}
            onClick={() => setFilters(prev => ({ ...prev, page: pagination.page - 1 }))}
          >
            Previous
          </button>
          <span className="page-info">
            Page {pagination.page} of {pagination.pages} ({pagination.total} total)
          </span>
          <button 
            className="btn btn-secondary" 
            disabled={pagination.page === pagination.pages}
            onClick={() => setFilters(prev => ({ ...prev, page: pagination.page + 1 }))}
          >
            Next
          </button>
        </div>
      )}

      {showCreateModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Create Appointment</h2>
              <button 
                className="icon-btn" 
                onClick={() => setShowCreateModal(false)}
              >
                ✕
              </button>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Patient *</label>
                  <select
                    className="form-input"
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
                  <label className="form-label">Date & Time *</label>
                  <input
                    type="datetime-local"
                    className="form-input"
                    value={createForm.appointment_datetime}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, appointment_datetime: e.target.value }))}
                    required
                  />
                </div>
                
                <div className="form-group">
                  <label className="form-label">Type *</label>
                  <select
                    className="form-input"
                    value={createForm.appointment_type}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, appointment_type: e.target.value as any }))}
                    required
                  >
                    {APPOINTMENT_TYPE_OPTIONS.map(type => (
                      <option key={type} value={type}>
                        {type.charAt(0).toUpperCase() + type.slice(1).replace('_', ' ')}
                      </option>
                    ))}
                  </select>
                </div>
                
                <div className="form-group">
                  <label className="form-label">Provider Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.provider_name}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, provider_name: e.target.value }))}
                    required
                  />
                </div>
                
                <div className="form-group">
                  <label className="form-label">Department</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.department}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, department: e.target.value }))}
                  />
                </div>
                
                <div className="form-group">
                  <label className="form-label">Reason</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.reason}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, reason: e.target.value }))}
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
                
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-input"
                    value={createForm.status || 'scheduled'}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, status: e.target.value as any }))}
                  >
                    {APPOINTMENT_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>
                        {status.charAt(0).toUpperCase() + status.slice(1).replace('_', ' ')}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              
              <div className="form-actions">
                <button 
                  type="button" 
                  className="btn btn-secondary" 
                  onClick={() => setShowCreateModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create Appointment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && editForm && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Edit Appointment</h2>
              <button 
                className="icon-btn" 
                onClick={() => setShowEditModal(false)}
              >
                ✕
              </button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Patient *</label>
                  <select
                    className="form-input"
                    value={editForm.patient_id}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, patient_id: e.target.value } : null)}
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
                  <label className="form-label">Date & Time *</label>
                  <input
                    type="datetime-local"
                    className="form-input"
                    value={editForm.appointment_datetime}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, appointment_datetime: e.target.value } : null)}
                    required
                  />
                </div>
                
                <div className="form-group">
                  <label className="form-label">Type *</label>
                  <select
                    className="form-input"
                    value={editForm.appointment_type}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, appointment_type: e.target.value as any } : null)}
                    required
                  >
                    {APPOINTMENT_TYPE_OPTIONS.map(type => (
                      <option key={type} value={type}>
                        {type.charAt(0).toUpperCase() + type.slice(1).replace('_', ' ')}
                      </option>
                    ))}
                  </select>
                </div>
                
                <div className="form-group">
                  <label className="form-label">Provider Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.provider_name}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, provider_name: e.target.value } : null)}
                    required
                  />
                </div>
                
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-input"
                    value={editForm.status || 'scheduled'}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, status: e.target.value as any } : null)}
                  >
                    {APPOINTMENT_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>
                        {status.charAt(0).toUpperCase() + status.slice(1).replace('_', ' ')}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              
              <div className="form-actions">
                <button 
                  type="button" 
                  className="btn btn-secondary" 
                  onClick={() => setShowEditModal(false)}
                >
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
        <div className={`toast ${toast.includes('Error') ? 'toast-error' : 'toast-success'}`}>
          {toast}
        </div>
      )}
    </div>
  )
}