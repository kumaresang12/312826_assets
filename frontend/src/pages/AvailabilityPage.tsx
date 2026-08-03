import { useState, useEffect } from 'react'
import { get_doctor_appointments } from '../api-client'
import type { AppointmentListResponse } from '../types'
import { APPOINTMENT_STATUS_OPTIONS } from '../types'
import DataTable, { Column } from '../components/DataTable'

export default function AvailabilityPage() {
  const [appointments, setAppointments] = useState<AppointmentListResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState({ date: new Date().toISOString().split('T')[0], status: '' })
  const [toast, setToast] = useState<string | null>(null)

  useEffect(() => {
    loadAppointments()
  }, [filters])

  const loadAppointments = async () => {
    setLoading(true)
    try {
      const data = await get_doctor_appointments(filters)
      setAppointments(data)
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setLoading(false)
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
    { key: 'patient', header: 'Patient', render: (_, row) => `${row.patient.first_name} ${row.patient.last_name}` },
    { key: 'appointment_type', header: 'Type' },
    { key: 'status', header: 'Status', render: (value) => <span className={getStatusClassName(String(value))}>{value}</span> },
    {
      key: 'notes',
      header: 'Notes',
      render: (value) => value ? String(value).substring(0, 50) + (String(value).length > 50 ? '...' : '') : '-'
    }
  ]

  return (
    <>
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">My Schedule</h2>
        </div>

        <div className="filters">
          <div className="filter-group">
            <label className="filter-label">Date</label>
            <input
              type="date"
              className="input"
              value={filters.date}
              onChange={(e) => setFilters({ ...filters, date: e.target.value })}
            />
          </div>
          <div className="filter-group">
            <label className="filter-label">Status</label>
            <select
              className="select"
              value={filters.status}
              onChange={(e) => setFilters({ ...filters, status: e.target.value })}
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
          emptyMessage="No appointments found for selected criteria."
        />
      </div>

      {toast && (
        <div className="toast toast-success">
          {toast}
          <button onClick={() => setToast(null)} style={{ marginLeft: '1rem' }}>×</button>
        </div>
      )}
    </>
  )
}