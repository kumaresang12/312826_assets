import { useState, useEffect } from 'react'
import { get_all_appointments, reject_appointment } from '../api-client'
import type { AppointmentListResponse, AdminAppointmentListParams } from '../types'
import DataTable, { Column } from '../components/DataTable'

export default function RejectPage() {
  const [appointments, setAppointments] = useState<AppointmentListResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [rejectModalOpen, setRejectModalOpen] = useState(false)
  const [selectedAppointment, setSelectedAppointment] = useState<string | null>(null)
  const [rejectReason, setRejectReason] = useState('')
  const [toast, setToast] = useState<string | null>(null)
  const [processing, setProcessing] = useState<string | null>(null)

  useEffect(() => {
    loadPendingAppointments()
  }, [])

  const loadPendingAppointments = async () => {
    setLoading(true)
    try {
      const data = await get_all_appointments({ status: 'PENDING_APPROVAL' })
      setAppointments(data)
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setLoading(false)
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
      loadPendingAppointments()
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

  const columns: Column<any>[] = [
    { key: 'appointment_date', header: 'Date', render: (value) => new Date(value).toLocaleDateString() },
    { key: 'start_time', header: 'Time' },
    { key: 'patient', header: 'Patient', render: (_, row) => `${row.patient.first_name} ${row.patient.last_name}` },
    { key: 'doctor', header: 'Doctor', render: (_, row) => `${row.doctor.first_name} ${row.doctor.last_name}` },
    { key: 'appointment_type', header: 'Type' },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <button
          className="btn btn-danger"
          onClick={() => openRejectModal(row.id)}
          disabled={processing === row.id}
        >
          {processing === row.id ? 'Rejecting...' : 'Reject'}
        </button>
      )
    }
  ]

  return (
    <>
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Pending Appointments - Reject</h2>
        </div>

        <DataTable
          data={appointments?.data || []}
          columns={columns}
          loading={loading}
          emptyMessage="No pending appointments found."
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
              <label className="form-label">Rejection Reason *</label>
              <textarea
                className="form-input"
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                rows={4}
                placeholder="Please provide a reason for rejection..."
                required
              />
            </div>
            <div className="form-actions">
              <button className="btn btn-outline" onClick={() => setRejectModalOpen(false)}>
                Cancel
              </button>
              <button
                className="btn btn-danger"
                onClick={handleReject}
                disabled={!rejectReason.trim()}
              >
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