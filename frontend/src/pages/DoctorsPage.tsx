import { useState, useEffect } from 'react'
import { get_doctors, get_doctor_availability } from '../api-client'
import type { DoctorListResponse, DoctorListParams, AvailabilitySlotListResponse } from '../types'
import DataTable, { Column } from '../components/DataTable'

export default function DoctorsPage() {
  const [doctors, setDoctors] = useState<DoctorListResponse | null>(null)
  const [availability, setAvailability] = useState<AvailabilitySlotListResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [availabilityModalOpen, setAvailabilityModalOpen] = useState(false)
  const [selectedDoctor, setSelectedDoctor] = useState<string | null>(null)
  const [filters, setFilters] = useState<DoctorListParams>({})
  const [toast, setToast] = useState<string | null>(null)

  useEffect(() => {
    loadDoctors()
  }, [filters])

  const loadDoctors = async () => {
    setLoading(true)
    try {
      const data = await get_doctors(filters)
      setDoctors(data)
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleViewAvailability = async (doctorId: string) => {
    try {
      const data = await get_doctor_availability(doctorId, {
        start_date: new Date().toISOString().split('T')[0],
        end_date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
      })
      setAvailability(data)
      setSelectedDoctor(doctorId)
      setAvailabilityModalOpen(true)
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const getAvailabilityStatusClassName = (status: string) => {
    switch (status) {
      case 'AVAILABLE': return 'status-pill status-confirmed'
      case 'UNAVAILABLE': return 'status-pill status-cancelled'
      case 'BUSY': return 'status-pill status-pending'
      default: return 'status-pill'
    }
  }

  const columns: Column<any>[] = [
    { key: 'first_name', header: 'Name', render: (_, row) => `${row.first_name} ${row.last_name}` },
    { key: 'specialization', header: 'Specialization' },
    { key: 'phone', header: 'Phone' },
    {
      key: 'availability_status',
      header: 'Status',
      render: (value) => (
        <span className={getAvailabilityStatusClassName(String(value))}>
          {value}
        </span>
      )
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button
            className="btn btn-outline"
            onClick={() => handleViewAvailability(row.id)}
          >
            View Availability
          </button>
        </div>
      )
    }
  ]

  const availabilityColumns: Column<any>[] = [
    { key: 'date', header: 'Date', render: (value) => new Date(value).toLocaleDateString() },
    { key: 'start_time', header: 'Start Time' },
    { key: 'end_time', header: 'End Time' },
    { key: 'slot_type', header: 'Type' },
    {
      key: 'is_available',
      header: 'Available',
      render: (value) => (
        <span className={value ? 'status-pill status-confirmed' : 'status-pill status-cancelled'}>
          {value ? 'Yes' : 'No'}
        </span>
      )
    }
  ]

  return (
    <>
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Doctors</h2>
        </div>

        <div className="filters">
          <div className="filter-group">
            <label className="filter-label">Specialization</label>
            <input
              type="text"
              className="input"
              placeholder="Filter by specialization"
              value={filters.specialization || ''}
              onChange={(e) => setFilters({ ...filters, specialization: e.target.value })}
            />
          </div>
          <div className="filter-group">
            <label className="filter-label">Availability Date</label>
            <input
              type="date"
              className="input"
              value={filters.availability_date || ''}
              onChange={(e) => setFilters({ ...filters, availability_date: e.target.value })}
            />
          </div>
          <button className="btn btn-outline" onClick={loadDoctors}>
            Refresh
          </button>
        </div>

        <DataTable
          data={doctors?.data || []}
          columns={columns}
          loading={loading}
          emptyMessage="No doctors found."
        />
      </div>

      {/* Availability Modal */}
      {availabilityModalOpen && (
        <div className="modal">
          <div className="modal-content" style={{ maxWidth: '48rem' }}>
            <div className="modal-header">
              <h3 className="modal-title">Doctor Availability</h3>
              <button className="close-btn" onClick={() => setAvailabilityModalOpen(false)}>×</button>
            </div>
            <DataTable
              data={availability?.data || []}
              columns={availabilityColumns}
              emptyMessage="No availability slots found."
            />
            <div className="form-actions">
              <button className="btn btn-outline" onClick={() => setAvailabilityModalOpen(false)}>
                Close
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