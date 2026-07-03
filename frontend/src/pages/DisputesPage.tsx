import { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { 
  get_disputes, 
  update_dispute_status,
  get_students
} from '../api-client'
import type { 
  DisputeResponse, 
  DisputesListParams, 
  DisputeStatus,
  StudentResponse,
  DisputeStatusUpdateRequest
} from '../types'
import { DISPUTE_STATUS_OPTIONS } from '../types'

export default function DisputesPage() {
  const [disputes, setDisputes] = useState<DisputeResponse[]>([])
  const [students, setStudents] = useState<StudentResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [showDetailsModal, setShowDetailsModal] = useState(false)
  const [selectedDispute, setSelectedDispute] = useState<DisputeResponse | null>(null)
  const [filters, setFilters] = useState<DisputesListParams>({})
  const [resolutionForm, setResolutionForm] = useState<DisputeStatusUpdateRequest>({
    status: 'pending',
    resolution_notes: ''
  })

  const loadDisputes = async (params: DisputesListParams = {}) => {
    try {
      setLoading(true)
      const response = await get_disputes(params)
      setDisputes(response.disputes)
      setError(null)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadStudents = async () => {
    try {
      const response = await get_students({ page_size: 100 })
      setStudents(response.students)
    } catch (err) {
      console.error('Failed to load students:', err)
    }
  }

  useEffect(() => {
    loadDisputes(filters)
    loadStudents()
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleFilterChange = (key: keyof DisputesListParams, value: string | string[]) => {
    setFilters(prev => ({
      ...prev,
      [key]: value || undefined
    }))
  }

  const handleStatusFilterChange = (status: DisputeStatus, checked: boolean) => {
    setFilters(prev => {
      const currentStatus = prev.status || []
      if (checked) {
        return { ...prev, status: [...currentStatus, status] }
      } else {
        return { ...prev, status: currentStatus.filter(s => s !== status) }
      }
    })
  }

  const handleStatusChange = async (dispute: DisputeResponse, newStatus: DisputeStatus) => {
    try {
      const updatedDispute = await update_dispute_status(dispute.id, {
        status: newStatus,
        resolution_notes: ''
      })
      setDisputes(prev => 
        prev.map(d => d.id === dispute.id ? updatedDispute : d)
      )
      setToast('Dispute status updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const openDetailsModal = (dispute: DisputeResponse) => {
    setSelectedDispute(dispute)
    setResolutionForm({
      status: dispute.status,
      resolution_notes: dispute.resolution_notes || ''
    })
    setShowDetailsModal(true)
  }

  const handleResolutionSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedDispute) return

    try {
      const updatedDispute = await update_dispute_status(selectedDispute.id, resolutionForm)
      setDisputes(prev => 
        prev.map(d => d.id === selectedDispute.id ? updatedDispute : d)
      )
      setShowDetailsModal(false)
      setToast('Dispute resolved successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const getStudentName = (studentId: string) => {
    const student = students.find(s => s.id === studentId)
    return student ? `${student.first_name} ${student.last_name}` : 'Unknown Student'
  }

  const columns: Column<DisputeResponse>[] = [
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'student_id',
      header: 'Student',
      render: (value) => getStudentName(String(value))
    },
    {
      key: 'attendance_id',
      header: 'Attendance Date',
      render: () => '-'
    },
    {
      key: 'reason',
      header: 'Reason',
      render: (value) => {
        const text = String(value || '')
        return text.length > 50 ? text.substring(0, 50) + '...' : text
      }
    },
    {
      key: 'status',
      header: 'Status',
      render: (_, row) => (
        <select
          value={row.status}
          onChange={(e) => handleStatusChange(row, e.target.value as DisputeStatus)}
          className={`form-select status-badge status-${row.status}`}
        >
          {DISPUTE_STATUS_OPTIONS.map(status => (
            <option key={status} value={status}>{status}</option>
          ))}
        </select>
      )
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button
            onClick={() => openDetailsModal(row)}
            className="btn btn-sm btn-secondary"
          >
            View Details
          </button>
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Disputes</h1>
        <p className="page-subtitle">Manage attendance disputes and resolutions</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Attendance Disputes</h2>
        </div>

        <div className="filters">
          <div className="form-group">
            <label className="form-label">Student</label>
            <select
              className="form-select"
              value={filters.student_id || ''}
              onChange={(e) => handleFilterChange('student_id', e.target.value)}
            >
              <option value="">All Students</option>
              {students.map(student => (
                <option key={student.id} value={student.id}>
                  {student.first_name} {student.last_name}
                </option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Status</label>
            <div className="checkbox-group">
              {DISPUTE_STATUS_OPTIONS.map(status => (
                <div key={status} className="checkbox-item">
                  <input
                    type="checkbox"
                    checked={filters.status?.includes(status) || false}
                    onChange={(e) => handleStatusFilterChange(status, e.target.checked)}
                  />
                  <label>{status}</label>
                </div>
              ))}
            </div>
          </div>
        </div>

        <DataTable
          data={disputes}
          columns={columns}
          loading={loading}
          error={error}
          emptyMessage="No disputes found"
        />
      </div>

      {showDetailsModal && selectedDispute && (
        <div className="modal-overlay" onClick={() => setShowDetailsModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Dispute Details</h3>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Student</label>
                <div>{getStudentName(selectedDispute.student_id)}</div>
              </div>
              <div className="form-group">
                <label className="form-label">Created</label>
                <div>{new Date(selectedDispute.created_at).toLocaleString()}</div>
              </div>
              <div className="form-group">
                <label className="form-label">Reason</label>
                <div>{selectedDispute.reason}</div>
              </div>
              {selectedDispute.evidence_description && (
                <div className="form-group">
                  <label className="form-label">Evidence Description</label>
                  <div>{selectedDispute.evidence_description}</div>
                </div>
              )}
              <form onSubmit={handleResolutionSubmit}>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-select"
                    value={resolutionForm.status}
                    onChange={(e) => setResolutionForm(prev => ({...prev, status: e.target.value as DisputeStatus}))}
                  >
                    {DISPUTE_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Resolution Notes</label>
                  <textarea
                    className="form-textarea"
                    value={resolutionForm.resolution_notes}
                    onChange={(e) => setResolutionForm(prev => ({...prev, resolution_notes: e.target.value}))}
                    placeholder="Add resolution notes..."
                  />
                </div>
                <div className="modal-footer">
                  <button
                    type="button"
                    onClick={() => setShowDetailsModal(false)}
                    className="btn btn-secondary"
                  >
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary">
                    Update Resolution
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