import React, { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { get_absence_requests, create_absence_request, update_absence_request, get_students } from '../api-client'
import { ABSENCE_REQUEST_STATUS_OPTIONS } from '../types'
import type { AbsenceRequestResponse, AbsenceRequestCreateRequest, AbsenceRequestListParams, AbsenceRequestStatus, StudentResponse } from '../types'

export default function AbsenceRequestsPage() {
  const [requests, setRequests] = useState<AbsenceRequestResponse[]>([])
  const [students, setStudents] = useState<StudentResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [filters, setFilters] = useState<AbsenceRequestListParams>({})
  const [editingStatus, setEditingStatus] = useState<string | null>(null)
  const [createForm, setCreateForm] = useState<AbsenceRequestCreateRequest>({
    student_id: '',
    date_from: '',
    date_to: '',
    reason: '',
    document_url: ''
  })

  useEffect(() => {
    loadData()
    loadStudents()
  }, [filters])

  const loadData = async () => {
    setLoading(true)
    try {
      const response = await get_absence_requests(filters)
      setRequests(response.absence_requests)
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadStudents = async () => {
    try {
      const response = await get_students()
      setStudents(response.students)
    } catch (error) {
      console.error('Failed to load students:', error)
    }
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newRequest = await create_absence_request(createForm)
      setRequests([...requests, newRequest])
      setShowCreateModal(false)
      setCreateForm({
        student_id: '',
        date_from: '',
        date_to: '',
        reason: '',
        document_url: ''
      })
      setToast('Absence request submitted successfully')
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const handleStatusUpdate = async (id: string, status: AbsenceRequestStatus) => {
    setEditingStatus(id)
    try {
      const updated = await update_absence_request(id, { status })
      setRequests(requests.map(r => r.id === id ? updated : r))
      setToast('Status updated successfully')
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setEditingStatus(null)
    }
  }

  const getStatusClass = (status: AbsenceRequestStatus) => {
    return `status-pill status-${status}`
  }

  const columns: Column<AbsenceRequestResponse>[] = [
    { key: 'student_name', header: 'Student' },
    { key: 'date_from', header: 'From Date' },
    { key: 'date_to', header: 'To Date' },
    { key: 'reason', header: 'Reason' },
    {
      key: 'status',
      header: 'Status',
      render: (value, row) => (
        <div style={{ position: 'relative' }}>
          <span
            className={getStatusClass(value as AbsenceRequestStatus)}
            onClick={() => setEditingStatus(editingStatus === row.id ? null : row.id)}
          >
            {value}
          </span>
          {editingStatus === row.id && (
            <div style={{
              position: 'absolute',
              top: '100%',
              left: 0,
              background: 'white',
              border: '1px solid var(--gray-300)',
              borderRadius: 'var(--border-radius)',
              boxShadow: 'var(--shadow)',
              zIndex: 10,
              minWidth: '120px'
            }}>
              {ABSENCE_REQUEST_STATUS_OPTIONS.map(status => (
                <button
                  key={status}
                  className="btn btn-sm"
                  style={{
                    display: 'block',
                    width: '100%',
                    textAlign: 'left',
                    border: 'none',
                    background: 'none',
                    padding: '0.5rem'
                  }}
                  onClick={() => handleStatusUpdate(row.id, status)}
                >
                  {status}
                </button>
              ))}
            </div>
          )}
        </div>
      )
    },
    { key: 'submitted_by', header: 'Submitted By' },
    {
      key: 'created_at',
      header: 'Submitted',
      render: (value) => new Date(value as string).toLocaleDateString()
    },
    {
      key: 'document_url',
      header: 'Document',
      render: (value) => value ? (
        <a
          href={value as string}
          target="_blank"
          rel="noopener noreferrer"
          className="btn btn-sm btn-secondary"
        >
          View Document
        </a>
      ) : null
    }
  ]

  if (loading) {
    return <div className="loading">Loading absence requests...</div>
  }

  return (
    <div>
      <div className="card-header">
        <h1 className="card-title">Absence Requests</h1>
        <button
          className="btn btn-primary"
          onClick={() => setShowCreateModal(true)}
        >
          + Submit Request
        </button>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="form-label">Student</label>
          <select
            className="form-select"
            value={filters.student_id || ''}
            onChange={(e) => setFilters({ ...filters, student_id: e.target.value || undefined })}
          >
            <option value="">All Students</option>
            {students.map(student => (
              <option key={student.id} value={student.id}>
                {student.first_name} {student.last_name}
              </option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="form-label">Status</label>
          <div className="checkbox-group">
            {ABSENCE_REQUEST_STATUS_OPTIONS.map(status => (
              <div key={status} className="checkbox-item">
                <input
                  type="checkbox"
                  id={status}
                  checked={filters.status === status}
                  onChange={(e) => setFilters({
                    ...filters,
                    status: e.target.checked ? status : undefined
                  })}
                />
                <label htmlFor={status}>{status}</label>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="card">
        <DataTable data={requests} columns={columns} />
      </div>

      {showCreateModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Submit Absence Request</h2>
              <button
                className="modal-close"
                onClick={() => setShowCreateModal(false)}
              >
                ×
              </button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="form-group">
                <label className="form-label">Student *</label>
                <select
                  className="form-select"
                  value={createForm.student_id}
                  onChange={(e) => setCreateForm({ ...createForm, student_id: e.target.value })}
                  required
                >
                  <option value="">Select Student</option>
                  {students.map(student => (
                    <option key={student.id} value={student.id}>
                      {student.first_name} {student.last_name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">From Date *</label>
                <input
                  type="date"
                  className="form-input"
                  value={createForm.date_from}
                  onChange={(e) => setCreateForm({ ...createForm, date_from: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">To Date *</label>
                <input
                  type="date"
                  className="form-input"
                  value={createForm.date_to}
                  onChange={(e) => setCreateForm({ ...createForm, date_to: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Reason *</label>
                <textarea
                  className="form-textarea"
                  value={createForm.reason}
                  onChange={(e) => setCreateForm({ ...createForm, reason: e.target.value })}
                  placeholder="Please provide reason for absence..."
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Document URL</label>
                <input
                  type="url"
                  className="form-input"
                  value={createForm.document_url}
                  onChange={(e) => setCreateForm({ ...createForm, document_url: e.target.value })}
                  placeholder="Optional supporting document URL"
                />
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Submit Request
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">
          {toast}
          <button
            style={{ marginLeft: '1rem', background: 'none', border: 'none', color: 'white' }}
            onClick={() => setToast(null)}
          >
            ×
          </button>
        </div>
      )}
    </div>
  )
}