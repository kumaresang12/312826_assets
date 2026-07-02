import { useState, useEffect } from 'react'
import { get_attendance_records, update_attendance } from '../api-client'
import DataTable from '../components/DataTable'
import type { AttendanceResponse, AttendanceListParams, AttendanceUpdateRequest } from '../types'
import { ATTENDANCE_STATUS_OPTIONS } from '../types'
import type { Column } from '../components/DataTable'

export default function AttendancePage() {
  const [attendance, setAttendance] = useState<AttendanceResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editingRecord, setEditingRecord] = useState<AttendanceResponse | null>(null)
  const [filters, setFilters] = useState<AttendanceListParams>({})
  const [editForm, setEditForm] = useState<AttendanceUpdateRequest>({})
  const [selectedStatuses, setSelectedStatuses] = useState<string[]>([])

  useEffect(() => {
    loadAttendance()
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const loadAttendance = async () => {
    try {
      setLoading(true)
      const filtersWithStatus = { ...filters }
      if (selectedStatuses.length > 0) {
        filtersWithStatus.status = selectedStatuses
      }
      const data = await get_attendance_records(filtersWithStatus)
      setAttendance(data.items)
      setError(null)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingRecord) return
    try {
      const updatedRecord = await update_attendance(editingRecord.id, editForm)
      setAttendance(prev => prev.map(record => record.id === updatedRecord.id ? updatedRecord : record))
      setShowEditModal(false)
      setEditingRecord(null)
      setEditForm({})
      setToast('Attendance record updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const openEditModal = (record: AttendanceResponse) => {
    setEditingRecord(record)
    setEditForm({
      status: record.status,
      notes: record.notes || ''
    })
    setShowEditModal(true)
  }

  const handleStatusFilter = (status: string) => {
    setSelectedStatuses(prev => 
      prev.includes(status)
        ? prev.filter(s => s !== status)
        : [...prev, status]
    )
  }

  useEffect(() => {
    setFilters(prev => ({ ...prev }))
    loadAttendance()
  }, [selectedStatuses])

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'present':
        return <span className="badge badge-success">Present</span>
      case 'absent':
        return <span className="badge badge-error">Absent</span>
      case 'tardy':
        return <span className="badge badge-warning">Tardy</span>
      case 'excused':
        return <span className="badge badge-info">Excused</span>
      default:
        return <span className="badge badge-gray">{status}</span>
    }
  }

  const columns: Column<AttendanceResponse>[] = [
    { 
      key: 'date', 
      header: 'Date',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    { key: 'student_name', header: 'Student' },
    { key: 'class_name', header: 'Class' },
    { 
      key: 'status', 
      header: 'Status',
      render: (value) => getStatusBadge(String(value))
    },
    { 
      key: 'notes', 
      header: 'Notes',
      render: (value) => value || '-'
    },
    { key: 'marked_by_name', header: 'Marked By' },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <button className="btn btn-sm btn-secondary" onClick={() => openEditModal(row)}>
          Edit
        </button>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Attendance Records</h1>
        <p className="page-subtitle">View and manage attendance records</p>
      </div>

      <div className="filters">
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
            {ATTENDANCE_STATUS_OPTIONS.map(status => (
              <div key={status} className="checkbox-item">
                <input
                  type="checkbox"
                  className="checkbox"
                  checked={selectedStatuses.includes(status)}
                  onChange={() => handleStatusFilter(status)}
                />
                <label style={{ textTransform: 'capitalize' }}>{status}</label>
              </div>
            ))}
          </div>
        </div>
      </div>

      {error && (
        <div className="toast toast-error">
          <strong>Error:</strong> {error}
        </div>
      )}

      {toast && (
        <div className="toast toast-success">
          {toast}
        </div>
      )}

      <DataTable
        data={attendance}
        columns={columns}
        loading={loading}
        emptyMessage="No attendance records found"
      />

      {showEditModal && editingRecord && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Edit Attendance Record</h3>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Student</label>
                  <input
                    className="form-input"
                    value={editingRecord.student_name}
                    disabled
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Date</label>
                  <input
                    className="form-input"
                    value={new Date(editingRecord.date).toLocaleDateString()}
                    disabled
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-input"
                    value={editForm.status || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, status: e.target.value as any }))}
                  >
                    {ATTENDANCE_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status} style={{ textTransform: 'capitalize' }}>
                        {status}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea
                    className="form-input"
                    rows={3}
                    value={editForm.notes || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, notes: e.target.value }))}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update Record
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}