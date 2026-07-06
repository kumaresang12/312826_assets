import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import DataTable, { Column } from '../components/DataTable'
import { 
  get_leave_requests, 
  create_leave_request, 
  update_leave_request, 
  approve_leave_request, 
  reject_leave_request,
  get_employees
} from '../api-client'
import type { 
  LeaveRequestResponse, 
  LeaveRequestCreate, 
  LeaveRequestUpdate, 
  LeaveRequestListParams,
  LeaveType,
  LeaveRequestStatus,
  EmployeeResponse
} from '../types'
import { LEAVE_TYPE_OPTIONS } from '../types'

export default function LeaveRequestsPage() {
  const navigate = useNavigate()
  const [requests, setRequests] = useState<LeaveRequestResponse[]>([])
  const [employees, setEmployees] = useState<EmployeeResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [showRejectModal, setShowRejectModal] = useState(false)
  const [selectedRequest, setSelectedRequest] = useState<LeaveRequestResponse | null>(null)
  const [pendingAction, setPendingAction] = useState<string | null>(null)
  
  const [filters, setFilters] = useState<LeaveRequestListParams>({})
  
  const [createForm, setCreateForm] = useState<LeaveRequestCreate>({
    leave_type: 'annual',
    start_date: '',
    end_date: '',
    reason: '',
    emergency_contact: '',
    document_urls: []
  })
  
  const [editForm, setEditForm] = useState<LeaveRequestUpdate | null>(null)
  const [rejectComments, setRejectComments] = useState('')

  useEffect(() => {
    loadData()
    loadEmployees()
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const loadData = async () => {
    try {
      setLoading(true)
      const response = await get_leave_requests(filters)
      setRequests(response.items)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadEmployees = async () => {
    try {
      const response = await get_employees({ page_size: 100 })
      setEmployees(response.items)
    } catch (err) {
      console.error('Failed to load employees:', err)
    }
  }

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await create_leave_request(createForm)
      setShowCreateModal(false)
      setCreateForm({
        leave_type: 'annual',
        start_date: '',
        end_date: '',
        reason: '',
        emergency_contact: '',
        document_urls: []
      })
      setToast('Leave request created successfully')
      loadData()
    } catch (err) {
      setError((err as Error).message)
    }
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedRequest || !editForm) return
    
    try {
      await update_leave_request(selectedRequest.id, editForm)
      setShowEditModal(false)
      setEditForm(null)
      setSelectedRequest(null)
      setToast('Leave request updated successfully')
      loadData()
    } catch (err) {
      setError((err as Error).message)
    }
  }

  const handleApprove = async (id: string) => {
    setPendingAction(id)
    try {
      await approve_leave_request(id, { comments: '' })
      setToast('Leave request approved successfully')
      loadData()
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setPendingAction(null)
    }
  }

  const handleRejectSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedRequest) return
    
    setPendingAction(selectedRequest.id)
    try {
      await reject_leave_request(selectedRequest.id, { comments: rejectComments })
      setShowRejectModal(false)
      setRejectComments('')
      setSelectedRequest(null)
      setToast('Leave request rejected successfully')
      loadData()
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setPendingAction(null)
    }
  }

  const openEditModal = (request: LeaveRequestResponse) => {
    setSelectedRequest(request)
    setEditForm({
      start_date: request.start_date,
      end_date: request.end_date,
      reason: request.reason,
      emergency_contact: request.emergency_contact || '',
      document_urls: request.document_urls
    })
    setShowEditModal(true)
  }

  const openRejectModal = (request: LeaveRequestResponse) => {
    setSelectedRequest(request)
    setShowRejectModal(true)
  }

  const getStatusBadgeClass = (status: LeaveRequestStatus) => {
    switch (status) {
      case 'pending': return 'badge badge-pending'
      case 'approved': return 'badge badge-approved'
      case 'rejected': return 'badge badge-rejected'
      case 'cancelled': return 'badge badge-cancelled'
      default: return 'badge badge-pending'
    }
  }

  const getLeaveTypeBadgeClass = (type: LeaveType) => {
    switch (type) {
      case 'annual': return 'badge badge-annual'
      case 'sick': return 'badge badge-sick'
      case 'maternity': return 'badge badge-maternity'
      case 'paternity': return 'badge badge-paternity'
      case 'compassionate': return 'badge badge-compassionate'
      default: return 'badge badge-annual'
    }
  }

  const columns: Column<LeaveRequestResponse>[] = [
    { key: 'employee_name', header: 'Employee' },
    { 
      key: 'leave_type', 
      header: 'Type',
      render: (value) => <span className={getLeaveTypeBadgeClass(value as LeaveType)}>{value}</span>
    },
    { key: 'start_date', header: 'Start Date' },
    { key: 'end_date', header: 'End Date' },
    { key: 'days_count', header: 'Days' },
    { 
      key: 'status', 
      header: 'Status',
      render: (value) => <span className={getStatusBadgeClass(value as LeaveRequestStatus)}>{value}</span>
    },
    { key: 'created_at', header: 'Created', render: (value) => new Date(value as string).toLocaleDateString() },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="table-actions">
          <button className="btn btn-secondary" onClick={() => openEditModal(row)}>
            Edit
          </button>
          {row.status === 'pending' && (
            <>
              <button 
                className="btn btn-success" 
                onClick={() => handleApprove(row.id)}
                disabled={pendingAction === row.id}
              >
                {pendingAction === row.id ? 'Approving...' : 'Approve'}
              </button>
              <button 
                className="btn btn-error" 
                onClick={() => openRejectModal(row)}
              >
                Reject
              </button>
            </>
          )}
        </div>
      )
    }
  ]

  if (loading) {
    return <div className="loading">Loading leave requests...</div>
  }

  return (
    <div>
      <div className="page-header">
        <h2 className="page-title">Leave Requests</h2>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          + New Request
        </button>
      </div>

      <div className="filters">
        <div className="form-group">
          <label className="form-label">Status</label>
          <select
            className="form-select"
            value={filters.status || ''}
            onChange={(e) => setFilters({ ...filters, status: e.target.value as LeaveRequestStatus || undefined })}
          >
            <option value="">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>

        <div className="form-group">
          <label className="form-label">Leave Type</label>
          <select
            className="form-select"
            value={filters.leave_type || ''}
            onChange={(e) => setFilters({ ...filters, leave_type: e.target.value as LeaveType || undefined })}
          >
            <option value="">All Types</option>
            {LEAVE_TYPE_OPTIONS.map(type => (
              <option key={type} value={type}>{type}</option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label className="form-label">Start Date From</label>
          <input
            type="date"
            className="form-input"
            value={filters.start_date_from || ''}
            onChange={(e) => setFilters({ ...filters, start_date_from: e.target.value || undefined })}
          />
        </div>

        <div className="form-group">
          <label className="form-label">Start Date To</label>
          <input
            type="date"
            className="form-input"
            value={filters.start_date_to || ''}
            onChange={(e) => setFilters({ ...filters, start_date_to: e.target.value || undefined })}
          />
        </div>

        <button className="btn btn-secondary" onClick={loadData}>
          Refresh
        </button>
      </div>

      {error && <div className="toast">{error}</div>}

      <DataTable data={requests} columns={columns} />

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Create Leave Request</h3>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Leave Type *</label>
                    <select
                      className="form-select"
                      required
                      value={createForm.leave_type}
                      onChange={(e) => setCreateForm({ ...createForm, leave_type: e.target.value as LeaveType })}
                    >
                      {LEAVE_TYPE_OPTIONS.map(type => (
                        <option key={type} value={type}>{type}</option>
                      ))}
                    </select>
                  </div>

                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Start Date *</label>
                      <input
                        type="date"
                        className="form-input"
                        required
                        value={createForm.start_date}
                        onChange={(e) => setCreateForm({ ...createForm, start_date: e.target.value })}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">End Date *</label>
                      <input
                        type="date"
                        className="form-input"
                        required
                        value={createForm.end_date}
                        onChange={(e) => setCreateForm({ ...createForm, end_date: e.target.value })}
                      />
                    </div>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Reason *</label>
                    <textarea
                      className="form-textarea"
                      required
                      value={createForm.reason}
                      onChange={(e) => setCreateForm({ ...createForm, reason: e.target.value })}
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Emergency Contact</label>
                    <input
                      type="text"
                      className="form-input"
                      value={createForm.emergency_contact}
                      onChange={(e) => setCreateForm({ ...createForm, emergency_contact: e.target.value })}
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Document URLs (JSON array)</label>
                    <textarea
                      className="form-textarea"
                      placeholder='["https://example.com/doc1.pdf", "https://example.com/doc2.pdf"]'
                      value={JSON.stringify(createForm.document_urls || [])}
                      onChange={(e) => {
                        try {
                          const urls = JSON.parse(e.target.value || '[]')
                          setCreateForm({ ...createForm, document_urls: urls })
                        } catch {
                          // Invalid JSON, ignore
                        }
                      }}
                    />
                  </div>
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

      {showEditModal && editForm && selectedRequest && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Leave Request</h3>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Start Date</label>
                      <input
                        type="date"
                        className="form-input"
                        value={editForm.start_date || ''}
                        onChange={(e) => setEditForm({ ...editForm, start_date: e.target.value })}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">End Date</label>
                      <input
                        type="date"
                        className="form-input"
                        value={editForm.end_date || ''}
                        onChange={(e) => setEditForm({ ...editForm, end_date: e.target.value })}
                      />
                    </div>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Reason</label>
                    <textarea
                      className="form-textarea"
                      value={editForm.reason || ''}
                      onChange={(e) => setEditForm({ ...editForm, reason: e.target.value })}
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Emergency Contact</label>
                    <input
                      type="text"
                      className="form-input"
                      value={editForm.emergency_contact || ''}
                      onChange={(e) => setEditForm({ ...editForm, emergency_contact: e.target.value })}
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Document URLs (JSON array)</label>
                    <textarea
                      className="form-textarea"
                      value={JSON.stringify(editForm.document_urls || [])}
                      onChange={(e) => {
                        try {
                          const urls = JSON.parse(e.target.value || '[]')
                          setEditForm({ ...editForm, document_urls: urls })
                        } catch {
                          // Invalid JSON, ignore
                        }
                      }}
                    />
                  </div>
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

      {showRejectModal && selectedRequest && (
        <div className="modal-overlay" onClick={() => setShowRejectModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Reject Leave Request</h3>
              <button className="modal-close" onClick={() => setShowRejectModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleRejectSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Rejection Comments *</label>
                  <textarea
                    className="form-textarea"
                    required
                    placeholder="Please provide a reason for rejection"
                    value={rejectComments}
                    onChange={(e) => setRejectComments(e.target.value)}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowRejectModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-error">
                  Reject Request
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('successfully') ? 'toast-success' : ''}`}>
          {toast}
        </div>
      )}
    </div>
  )
}