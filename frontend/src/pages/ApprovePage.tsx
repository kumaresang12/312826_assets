import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { get_leave_requests, approve_leave_request, get_leave_types } from '../api-client'
import DataTable from '../components/DataTable'
import type { LeaveRequestResponse, LeaveRequestListParams, LeaveTypeResponse, ApprovalRequest } from '../types'

export default function ApprovePage() {
  const navigate = useNavigate()
  const [requests, setRequests] = useState<LeaveRequestResponse[]>([])
  const [leaveTypes, setLeaveTypes] = useState<LeaveTypeResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filters, setFilters] = useState<LeaveRequestListParams>({ status: 'SUBMITTED' })
  const [total, setTotal] = useState(0)
  const [showApprovalModal, setShowApprovalModal] = useState(false)
  const [approvalRequest, setApprovalRequest] = useState<LeaveRequestResponse | null>(null)
  const [approvalForm, setApprovalForm] = useState<ApprovalRequest>({ comments: '' })
  const [toast, setToast] = useState<string | null>(null)
  const [approving, setApproving] = useState<string | null>(null)

  useEffect(() => {
    loadLeaveTypes()
    loadRequests()
  }, [filters])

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

  const openApprovalModal = (request: LeaveRequestResponse) => {
    setApprovalRequest(request)
    setApprovalForm({ comments: '' })
    setShowApprovalModal(true)
  }

  const handleApprovalSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!approvalRequest) return

    try {
      setApproving(approvalRequest.id)
      const updatedRequest = await approve_leave_request(approvalRequest.id, approvalForm)
      setRequests(prev => prev.map(r => r.id === updatedRequest.id ? updatedRequest : r))
      setShowApprovalModal(false)
      setApprovalRequest(null)
      setApprovalForm({ comments: '' })
      setToast('Leave request approved successfully')
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setApproving(null)
    }
  }

  const handleQuickApprove = async (request: LeaveRequestResponse) => {
    try {
      setApproving(request.id)
      const updatedRequest = await approve_leave_request(request.id, { comments: 'Approved' })
      setRequests(prev => prev.map(r => r.id === updatedRequest.id ? updatedRequest : r))
      setToast('Leave request approved successfully')
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setApproving(null)
    }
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
            className="btn btn-success btn-sm"
            onClick={() => handleQuickApprove(row)}
            disabled={approving === row.id}
          >
            {approving === row.id ? 'Approving...' : 'Quick Approve'}
          </button>
          <button
            className="btn btn-primary btn-sm"
            onClick={() => openApprovalModal(row)}
          >
            Approve with Comments
          </button>
          <button
            className="btn btn-error btn-sm"
            onClick={() => navigate('/reject', { state: { request: row } })}
          >
            Reject
          </button>
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Pending Approvals</h1>
        <p className="page-subtitle">Review and approve team leave requests</p>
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
            <option value="SUBMITTED">Submitted</option>
            <option value="MANAGER_REVIEW">Manager Review</option>
            <option value="ESCALATED">Escalated</option>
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
          <label className="filter-label">Employee</label>
          <input
            type="text"
            className="input"
            placeholder="Search employee..."
            value={filters.employee_id || ''}
            onChange={(e) => handleFilterChange('employee_id', e.target.value)}
          />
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
        <button className="btn btn-secondary" onClick={() => setFilters({ status: 'SUBMITTED' })}>
          Reset Filters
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
        emptyMessage="No pending requests found"
      />

      {total > 0 && (
        <div className="card" style={{ marginTop: '1rem' }}>
          <div className="card-content">
            <p>Showing {requests.length} of {total} requests</p>
          </div>
        </div>
      )}

      {showApprovalModal && approvalRequest && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Approve Leave Request</h3>
              <button className="modal-close" onClick={() => setShowApprovalModal(false)}>×</button>
            </div>
            <form onSubmit={handleApprovalSubmit}>
              <div className="modal-body">
                <div style={{ marginBottom: '1rem', padding: '1rem', background: 'var(--bg-accent)', borderRadius: 'var(--radius-sm)' }}>
                  <strong>{approvalRequest.employee_name}</strong> - {approvalRequest.leave_type}
                  <br />
                  {approvalRequest.start_date} to {approvalRequest.end_date} ({approvalRequest.total_days} days)
                </div>
                <div className="form-group">
                  <label className="form-label">Approval Comments <span className="form-required">*</span></label>
                  <textarea
                    className="textarea"
                    rows={4}
                    maxLength={1000}
                    value={approvalForm.comments}
                    onChange={(e) => setApprovalForm(prev => ({ ...prev, comments: e.target.value }))}
                    placeholder="Add your approval comments..."
                    required
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowApprovalModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-success" disabled={approving !== null}>
                  {approving ? 'Approving...' : 'Approve Request'}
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