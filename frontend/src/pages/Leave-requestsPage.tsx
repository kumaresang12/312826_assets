import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_leave_requests, get_leave_request, create_leave_request, update_leave_request, get_leave_types } from '../api-client'
import DataTable from '../components/DataTable'
import type { LeaveRequestResponse, LeaveRequestListParams, LeaveRequestCreate, LeaveRequestUpdate, LeaveTypeResponse } from '../types'
import { LEAVE_REQUEST_STATUS_OPTIONS } from '../types'

export default function LeaveRequestsPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [requests, setRequests] = useState<LeaveRequestResponse[]>([])
  const [selectedRequest, setSelectedRequest] = useState<LeaveRequestResponse | null>(null)
  const [leaveTypes, setLeaveTypes] = useState<LeaveTypeResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filters, setFilters] = useState<LeaveRequestListParams>({})
  const [total, setTotal] = useState(0)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editingRequest, setEditingRequest] = useState<LeaveRequestResponse | null>(null)
  const [createForm, setCreateForm] = useState<LeaveRequestCreate>({
    leave_type: '',
    start_date: '',
    end_date: '',
    reason: '',
    half_day: false
  })
  const [updateForm, setUpdateForm] = useState<LeaveRequestUpdate>({})
  const [toast, setToast] = useState<string | null>(null)

  useEffect(() => {
    loadLeaveTypes()
    if (id) {
      loadRequest(id)
    } else {
      loadRequests()
    }
  }, [id, filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const loadRequests = async () => {
    try {
      setLoading(true)
      const data = await get_leave_requests(filters)
      setRequests(data.requests)
      setTotal(data.total)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadRequest = async (requestId: string) => {
    try {
      setLoading(true)
      const request = await get_leave_request(requestId)
      setSelectedRequest(request)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadLeaveTypes = async () => {
    try {
      const data = await get_leave_types()
      setLeaveTypes(data.leave_types)
    } catch (err) {
      console.error('Failed to load leave types:', err)
    }
  }

  const handleFilterChange = (key: keyof LeaveRequestListParams, value: string | number) => {
    setFilters(prev => ({ ...prev, [key]: value || undefined }))
  }

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newRequest = await create_leave_request(createForm)
      setRequests(prev => [newRequest, ...prev])
      setShowCreateModal(false)
      setCreateForm({
        leave_type: '',
        start_date: '',
        end_date: '',
        reason: '',
        half_day: false
      })
      setToast('Leave request created successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingRequest) return
    
    try {
      const updatedRequest = await update_leave_request(editingRequest.id, updateForm)
      setRequests(prev => prev.map(r => r.id === updatedRequest.id ? updatedRequest : r))
      if (selectedRequest?.id === updatedRequest.id) {
        setSelectedRequest(updatedRequest)
      }
      setShowEditModal(false)
      setEditingRequest(null)
      setUpdateForm({})
      setToast('Leave request updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const openEditModal = (request: LeaveRequestResponse) => {
    setEditingRequest(request)
    setUpdateForm({
      leave_type: request.leave_type,
      start_date: request.start_date,
      end_date: request.end_date,
      reason: request.reason,
      half_day: request.half_day
    })
    setShowEditModal(true)
  }

  if (id && selectedRequest) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Leave Request Details</h1>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button className="btn btn-primary" onClick={() => openEditModal(selectedRequest)}>
              Edit
            </button>
            <button className="btn btn-secondary" onClick={() => navigate(-1)}>
              ← Back
            </button>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">{selectedRequest.leave_type} Request</h2>
            <span className={`status-badge status-${selectedRequest.status.toLowerCase()}`}>
              {selectedRequest.status}
            </span>
          </div>
          <div className="card-content">
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1rem' }}>
              <div>
                <strong>Employee:</strong> {selectedRequest.employee_name}
              </div>
              <div>
                <strong>Leave Type:</strong> {selectedRequest.leave_type}
              </div>
              <div>
                <strong>Start Date:</strong> {selectedRequest.start_date}
              </div>
              <div>
                <strong>End Date:</strong> {selectedRequest.end_date}
              </div>
              <div>
                <strong>Total Days:</strong> {selectedRequest.total_days}
              </div>
              <div>
                <strong>Half Day:</strong> {selectedRequest.half_day ? 'Yes' : 'No'}
              </div>
              <div>
                <strong>Approver:</strong> {selectedRequest.approver_name || 'N/A'}
              </div>
              <div>
                <strong>Approved At:</strong> {selectedRequest.approved_at ? new Date(selectedRequest.approved_at).toLocaleDateString() : 'N/A'}
              </div>
            </div>
            <div style={{ marginTop: '1rem' }}>
              <strong>Reason:</strong>
              <p style={{ marginTop: '0.5rem', padding: '1rem', background: 'var(--bg-accent)', borderRadius: 'var(--radius-sm)' }}>
                {selectedRequest.reason}
              </p>
            </div>
            {selectedRequest.approval_comments && (
              <div style={{ marginTop: '1rem' }}>
                <strong>Approval Comments:</strong>
                <p style={{ marginTop: '0.5rem', padding: '1rem', background: 'var(--bg-accent)', borderRadius: 'var(--radius-sm)' }}>
                  {selectedRequest.approval_comments}
                </p>
              </div>
            )}
          </div>
        </div>

        {showEditModal && editingRequest && (
          <div className="modal-overlay">
            <div className="modal">
              <div className="modal-header">
                <h3 className="modal-title">Edit Leave Request</h3>
                <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
              </div>
              <form onSubmit={handleEditSubmit}>
                <div className="modal-body">
                  <div className="form-group">
                    <label className="form-label">Leave Type <span className="form-required">*</span></label>
                    <select
                      className="select"
                      value={updateForm.leave_type || ''}
                      onChange={(e) => setUpdateForm(prev => ({ ...prev, leave_type: e.target.value }))}
                      required
                    >
                      <option value="">Select leave type</option>
                      {leaveTypes.map(type => (
                        <option key={type.id} value={type.name}>{type.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Start Date <span className="form-required">*</span></label>
                    <input
                      type="date"
                      className="input"
                      value={updateForm.start_date || ''}
                      onChange={(e) => setUpdateForm(prev => ({ ...prev, start_date: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">End Date <span className="form-required">*</span></label>
                    <input
                      type="date"
                      className="input"
                      value={updateForm.end_date || ''}
                      onChange={(e) => setUpdateForm(prev => ({ ...prev, end_date: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <div className="checkbox-item">
                      <input
                        type="checkbox"
                        id="half_day"
                        checked={updateForm.half_day || false}
                        onChange={(e) => setUpdateForm(prev => ({ ...prev, half_day: e.target.checked }))}
                      />
                      <label htmlFor="half_day">Half Day</label>
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Reason <span className="form-required">*</span></label>
                    <textarea
                      className="textarea"
                      rows={4}
                      maxLength={2000}
                      value={updateForm.reason || ''}
                      onChange={(e) => setUpdateForm(prev => ({ ...prev, reason: e.target.value }))}
                      required
                    />
                  </div>
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary">
                    Update Request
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

  const columns = [
    {
      key: 'employee_name' as keyof LeaveRequestResponse,
      header: 'Employee'
    },
    {
      key: 'leave_type' as keyof LeaveRequestResponse,
      header: 'Leave Type'
    },
    {
      key: 'start_date' as keyof LeaveRequestResponse,
      header: 'Start Date'
    },
    {
      key: 'end_date' as keyof LeaveRequestResponse,
      header: 'End Date'
    },
    {
      key: 'total_days' as keyof LeaveRequestResponse,
      header: 'Total Days'
    },
    {
      key: 'status' as keyof LeaveRequestResponse,
      header: 'Status',
      render: (value: LeaveRequestResponse[keyof LeaveRequestResponse]) => (
        <span className={`status-badge status-${String(value).toLowerCase()}`}>
          {String(value)}
        </span>
      )
    },
    {
      key: 'created_at' as keyof LeaveRequestResponse,
      header: 'Created',
      render: (value: LeaveRequestResponse[keyof LeaveRequestResponse]) => 
        new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'id' as keyof LeaveRequestResponse,
      header: 'Actions',
      render: (_: LeaveRequestResponse[keyof LeaveRequestResponse], row: LeaveRequestResponse) => (
        <div className="actions">
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => navigate(`/requests/${row.id}`)}
          >
            View Details
          </button>
          <button
            className="btn btn-primary btn-sm"
            onClick={() => openEditModal(row)}
          >
            Edit
          </button>
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">My Leave Requests</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          + New Request
        </button>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="select"
            value={filters.status || ''}
            onChange={(e) => handleFilterChange('status', e.target.value)}
          >
            <option value="">All</option>
            {LEAVE_REQUEST_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Leave Type</label>
          <select
            className="select"
            value={filters.leave_type || ''}
            onChange={(e) => handleFilterChange('leave_type', e.target.value)}
          >
            <option value="">All</option>
            {leaveTypes.map(type => (
              <option key={type.id} value={type.name}>{type.name}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Start Date</label>
          <input
            type="date"
            className="input"
            value={filters.start_date || ''}
            onChange={(e) => handleFilterChange('start_date', e.target.value)}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">End Date</label>
          <input
            type="date"
            className="input"
            value={filters.end_date || ''}
            onChange={(e) => handleFilterChange('end_date', e.target.value)}
          />
        </div>
        <button className="btn btn-secondary" onClick={() => setFilters({})}>
          Clear Filters
        </button>
      </div>

      {error && (
        <div className="card">
          <div className="card-content">
            <p style={{ color: 'var(--error)' }}>Error: {error}</p>
          </div>
        </div>
      )}

      <DataTable
        data={requests}
        columns={columns}
        loading={loading}
        emptyMessage="No leave requests found"
      />

      {total > 0 && (
        <div className="card" style={{ marginTop: '1rem' }}>
          <div className="card-content">
            <p>Showing {requests.length} of {total} requests</p>
          </div>
        </div>
      )}

      {showCreateModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Create Leave Request</h3>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Leave Type <span className="form-required">*</span></label>
                  <select
                    className="select"
                    value={createForm.leave_type}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, leave_type: e.target.value }))}
                    required
                  >
                    <option value="">Select leave type</option>
                    {leaveTypes.map(type => (
                      <option key={type.id} value={type.name}>{type.name}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Start Date <span className="form-required">*</span></label>
                  <input
                    type="date"
                    className="input"
                    value={createForm.start_date}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, start_date: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">End Date <span className="form-required">*</span></label>
                  <input
                    type="date"
                    className="input"
                    value={createForm.end_date}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, end_date: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <div className="checkbox-item">
                    <input
                      type="checkbox"
                      id="create_half_day"
                      checked={createForm.half_day}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, half_day: e.target.checked }))}
                    />
                    <label htmlFor="create_half_day">Half Day</label>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Reason <span className="form-required">*</span></label>
                  <textarea
                    className="textarea"
                    rows={4}
                    maxLength={2000}
                    value={createForm.reason}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, reason: e.target.value }))}
                    required
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create Request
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