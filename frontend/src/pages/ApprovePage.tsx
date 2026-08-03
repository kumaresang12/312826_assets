import { useState, useEffect } from 'react'
import { get_all_appointments, approve_appointment, reject_appointment } from '../api-client'
import type { AppointmentListResponse, AdminAppointmentListParams } from '../types'
import { APPOINTMENT_STATUS_OPTIONS } from '../types'
import DataTable, { Column } from '../components/DataTable'

export default function ApprovePage() {
  const [appointments, setAppointments] = useState<AppointmentListResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState<AdminAppointmentListParams>({})
  const [rejectModalOpen, setRejectModalOpen] = useState(false)
  const [selectedAppointment, setSelectedAppointment] = useState<string | null>(null)
  const [rejectReason, setRejectReason] = useState('')
  const [toast, setToast] = useState<string | null>(null)
  const [processing, setProcessing] = useState<string | null>(null)

  useEffect(() => {
    loadAppointments()
  }, [filters])

  const loadAppointments = async () => {
    setLoading(true)
    try {
      const data = await get_all_appointments(filters)
      setAppointments(data)
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleApprove = async (id: string) => {
    setProcessing(id)
    try {
      await approve_appointment(id)
      setToast('Appointment approved successfully')
      loadAppointments()
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setProcessing(null)
    }
  }

  const handleReject = async () => {
    if (!selectedAppointment) return
    setProcessing(selectedAppointment)
    try {
      await reject_appointment(selectedAppointment, { reason: rejectReason })
      setRejectModalOpen(false)
      setSelectedAppointment(null)
      setRejectReason('')
      setToast('Appointment rejected successfully')
      loadAppointments()
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setProcessing(null)
    }
  }

  const openRejectModal = (id: string) => {
    setSelectedAppointment(id)
    setRejectModalOpen(true)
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
    { key: 'patient', header: 'Patient', render: (_, row) => `${row.patient.first_name} ${row.patient.last_name}` },
    { key: 'doctor', header: 'Doctor', render: (_, row) => `${row.doctor.first_name} ${row.doctor.last_name}` },
    { key: 'appointment_type', header: 'Type' },
    { key: 'status', header: 'Status', render: (value) => <span className={getStatusClassName(String(value))}>{value}</span> },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          {row.status === 'PENDING_APPROVAL' && (
            <>
              <button
                className="btn btn-success"
                onClick={() => handleApprove(row.id)}
                disabled={processing === row.id}
              >
                {processing === row.id ? 'Approving...' : 'Approve'}
              </button>
              <button
                className="btn btn-danger"
                onClick={() => openRejectModal(row.id)}
                disabled={processing === row.id}
              >
                Reject
              </button>
            </>
          )}
        </div>
      )
    }
  ]

  return (
    <>
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">All Appointments</h2>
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
          <div className="filter-group">
            <label className="filter-label">Date</label>
            <input
              type="date"
              className="input"
              value={filters.date || ''}
              onChange={(e) => setFilters({ ...filters, date: e.target.value })}
            />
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

      {/* Reject Modal */}
      {rejectModalOpen && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Reject Appointment</h3>
              <button className="close-btn" onClick={() => setRejectModalOpen(false)}>×</button>
            </div>
            <div className="form-group">
              <label className="form-label">Rejection Reason</label>
              <textarea
                className="form-input"
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                rows={4}
                placeholder="Please provide a reason for rejection..."
              />
            </div>
            <div className="form-actions">
              <button className="btn btn-outline" onClick={() => setRejectModalOpen(false)}>
                Cancel
              </button>
              <button className="btn btn-danger" onClick={handleReject}>
                Reject Appointment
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