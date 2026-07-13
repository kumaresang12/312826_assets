import React, { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { get_schedules, create_schedule, update_schedule, delete_schedule, get_doctors } from '../api-client'
import type { ScheduleResponse, ScheduleRequest, ScheduleListParams, ScheduleStatus, DoctorResponse } from '../types'
import { SCHEDULE_STATUS_OPTIONS } from '../types'

function SchedulesPage() {
  const [schedules, setSchedules] = useState<ScheduleResponse[]>([])
  const [doctors, setDoctors] = useState<DoctorResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [filters, setFilters] = useState<ScheduleListParams>({})
  const [modalOpen, setModalOpen] = useState(false)
  const [editingSchedule, setEditingSchedule] = useState<ScheduleResponse | null>(null)
  const [formData, setFormData] = useState<ScheduleRequest>({
    doctor_id: '',
    date: '',
    start_time: '',
    end_time: '',
    status: 'available',
    notes: ''
  })
  const [submitting, setSubmitting] = useState(false)

  const loadSchedules = async (params: ScheduleListParams = {}) => {
    try {
      setLoading(true)
      const response = await get_schedules(params)
      setSchedules(response.schedules)
      setError(null)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadDoctors = async () => {
    try {
      const response = await get_doctors({ page_size: 100 })
      setDoctors(response.doctors)
    } catch (err) {
      console.error('Failed to load doctors:', err)
    }
  }

  useEffect(() => {
    loadSchedules(filters)
  }, [filters])

  useEffect(() => {
    loadDoctors()
  }, [])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleFilterChange = (key: keyof ScheduleListParams, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value || undefined }))
  }

  const openCreateModal = () => {
    setFormData({
      doctor_id: '',
      date: '',
      start_time: '',
      end_time: '',
      status: 'available',
      notes: ''
    })
    setEditingSchedule(null)
    setModalOpen(true)
  }

  const openEditModal = (schedule: ScheduleResponse) => {
    setFormData({
      doctor_id: schedule.doctor_id,
      date: schedule.date,
      start_time: schedule.start_time,
      end_time: schedule.end_time,
      status: schedule.status,
      notes: schedule.notes
    })
    setEditingSchedule(schedule)
    setModalOpen(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      if (editingSchedule) {
        const updated = await update_schedule(editingSchedule.id, formData)
        setSchedules(prev => prev.map(s => s.id === editingSchedule.id ? updated : s))
        setToast('Schedule updated successfully')
      } else {
        const created = await create_schedule(formData)
        setSchedules(prev => [...prev, created])
        setToast('Schedule created successfully')
      }
      setModalOpen(false)
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this schedule?')) return
    try {
      await delete_schedule(id)
      setSchedules(prev => prev.filter(s => s.id !== id))
      setToast('Schedule deleted successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleStatusChange = async (schedule: ScheduleResponse, newStatus: ScheduleStatus) => {
    try {
      const updated = await update_schedule(schedule.id, { ...schedule, status: newStatus })
      setSchedules(prev => prev.map(s => s.id === schedule.id ? updated : s))
      setToast('Status updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const columns: Column<ScheduleResponse>[] = [
    { key: 'doctor_name', header: 'Doctor' },
    {
      key: 'date',
      header: 'Date',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    { key: 'start_time', header: 'Start Time' },
    { key: 'end_time', header: 'End Time' },
    {
      key: 'status',
      header: 'Status',
      render: (_, row) => (
        <select
          className={`status-pill status-${row.status}`}
          value={row.status}
          onChange={(e) => handleStatusChange(row, e.target.value as ScheduleStatus)}
        >
          {SCHEDULE_STATUS_OPTIONS.map(status => (
            <option key={status} value={status}>{status}</option>
          ))}
        </select>
      )
    },
    { key: 'notes', header: 'Notes' },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="action-buttons">
          <button className="icon-btn" onClick={() => openEditModal(row)}>✏️</button>
          <button className="icon-btn" onClick={() => handleDelete(row.id)}>🗑️</button>
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Schedules</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>
          + Add Schedule
        </button>
      </div>

      {error && <div className="error">{error}</div>}

      <div className="filters">
        <select
          className="filter-input"
          onChange={(e) => handleFilterChange('doctor_id', e.target.value)}
        >
          <option value="">All Doctors</option>
          {doctors.map(doctor => (
            <option key={doctor.id} value={doctor.id}>{doctor.name}</option>
          ))}
        </select>
        <input
          type="date"
          className="filter-input"
          placeholder="From Date"
          onChange={(e) => handleFilterChange('date_from', e.target.value)}
        />
        <input
          type="date"
          className="filter-input"
          placeholder="To Date"
          onChange={(e) => handleFilterChange('date_to', e.target.value)}
        />
        <select
          className="filter-input"
          onChange={(e) => handleFilterChange('status', e.target.value)}
        >
          <option value="">All Status</option>
          {SCHEDULE_STATUS_OPTIONS.map(status => (
            <option key={status} value={status}>{status}</option>
          ))}
        </select>
      </div>

      <DataTable
        data={schedules}
        columns={columns}
        loading={loading}
        emptyMessage="No schedules found"
      />

      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">
                {editingSchedule ? 'Edit Schedule' : 'Create Schedule'}
              </h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>×</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label">Doctor *</label>
                <select
                  className="form-select"
                  value={formData.doctor_id}
                  onChange={(e) => setFormData(prev => ({ ...prev, doctor_id: e.target.value }))}
                  required
                >
                  <option value="">Select Doctor</option>
                  {doctors.map(doctor => (
                    <option key={doctor.id} value={doctor.id}>{doctor.name}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Date *</label>
                <input
                  type="date"
                  className="form-input"
                  value={formData.date}
                  onChange={(e) => setFormData(prev => ({ ...prev, date: e.target.value }))}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Start Time *</label>
                <input
                  type="time"
                  className="form-input"
                  value={formData.start_time}
                  onChange={(e) => setFormData(prev => ({ ...prev, start_time: e.target.value }))}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">End Time *</label>
                <input
                  type="time"
                  className="form-input"
                  value={formData.end_time}
                  onChange={(e) => setFormData(prev => ({ ...prev, end_time: e.target.value }))}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select
                  className="form-select"
                  value={formData.status}
                  onChange={(e) => setFormData(prev => ({ ...prev, status: e.target.value as ScheduleStatus }))}
                >
                  {SCHEDULE_STATUS_OPTIONS.map(status => (
                    <option key={status} value={status}>{status}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea
                  className="form-textarea"
                  value={formData.notes}
                  onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
                />
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Saving...' : (editingSchedule ? 'Update' : 'Create')}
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

export default SchedulesPage