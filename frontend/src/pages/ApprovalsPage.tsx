import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import DataTable, { Column } from '../components/DataTable'
import { get_pending_approvals, approve_leave_request, reject_leave_request } from '../api-client'
import type { ApprovalResponse, ApprovalListParams, ApprovalRequest, RejectionRequest } from '../types'
import { APPROVAL_LEVEL_OPTIONS, LEAVE_TYPE_OPTIONS } from '../types'

export default function ApprovalsPage() {
  const navigate = useNavigate()
  const [approvals, setApprovals] = useState<ApprovalResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [filters, setFilters] = useState<ApprovalListParams>({})
  const [showApprovalModal, setShowApprovalModal] = useState(false)
  const [showRejectModal, setShowRejectModal] = useState(false)
  const [selectedApproval, setSelectedApproval] = useState<ApprovalResponse | null>(null)
  const [approvalForm, setApprovalForm] = useState<ApprovalRequest>({
    approver_id: '',
    comments: ''
  })
  const [rejectionForm, setRejectionForm] = useState<RejectionRequest>({
    approver_id: '',
    reason: ''
  })
  const [submitting, setSubmitting] = useState(false)

  const loadApprovals = async (params: ApprovalListParams = {}) => {
    try {
      setLoading(true)
      const response = await get_pending_approvals(params)
      setApprovals(response.data)
      setError(null)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadApprovals(filters)
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleFilterChange = (key: keyof ApprovalListParams, value: string | boolean) => {
    setFilters(prev => ({ ...prev, [key]: value === '' ? undefined : value }))
  }

  const handleApprove = (approval: ApprovalResponse) => {
    setSelectedApproval(approval)
    setApprovalForm({ approver_id: '', comments: '' })
    setShowApprovalModal(true)
  }

  const handleReject = (approval: ApprovalResponse) => {
    setSelectedApproval(approval)
    setRejectionForm({ approver_id: '', reason: '' })
    setShowRejectModal(true)
  }

  const submitApproval = async () => {
    if (!selectedApproval) return
    try {
      setSubmitting(true)
      await approve_leave_request(selectedApproval.leave_request_id, approvalForm)
      setToast('Leave request approved successfully')
      setShowApprovalModal(false)
      setSelectedApproval(null)
      loadApprovals(filters)
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  const submitRejection = async () => {
    if (!selectedApproval) return
    try {
      setSubmitting(true)
      await reject_leave_request(selectedApproval.leave_request_id, rejectionForm)
      setToast('Leave request rejected successfully')
      setShowRejectModal(false)
      setSelectedApproval(null)
      loadApprovals(filters)
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  const getLeaveTypeBadgeClass = (type: string) => {
    switch (type) {
      case 'annual': return 'badge-annual'
      case 'sick': return 'badge-sick'
      case 'maternity': return 'badge-maternity'
      case 'paternity': return 'badge-paternity'
      case 'compassionate': return 'badge-compassionate'
      default: return 'badge-annual'
    }
  }

  const getApprovalLevelBadgeClass = (level: string) => {
    switch (level) {
      case 'manager': return 'badge-manager'
      case 'hr': return 'badge-hr'
      default: return 'badge-manager'
    }
  }

  const columns: Column<ApprovalResponse>[] = [
    { 
      key: 'employee_name', 
      header: 'Employee',
      render: (_, row) => (
        <button 
          className="button button-secondary button-sm"
          onClick={() => navigate(`/employees/${row.id}`)}
        >
          {row.employee_name}
        </button>
      )
    },
    { 
      key: 'leave_type', 
      header: 'Leave Type',
      render: (value) => <span className={`badge ${getLeaveTypeBadgeClass(String(value))}`}>{value}</span>
    },
    { key: 'start_date', header: 'Start Date' },
    { key: 'days_requested', header: 'Days' },
    { 
      key: 'approval_level', 
      header: 'Level',
      render: (value) => <span className={`badge ${getApprovalLevelBadgeClass(String(value))}`}>{value}</span>
    },
    { 
      key: 'due_at', 
      header: 'Due Date',
      render: (value, row) => (
        <div>
          <div>{new Date(String(value)).toLocaleDateString()}</div>
          {row.is_overdue && (
            <span className="overdue-indicator">⚠️ Overdue</span>
          )}
        </div>
      )
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="action-buttons">
          <button 
            className="button button-success button-sm"
            onClick={() => handleApprove(row)}
          >
            Approve
          </button>
          <button 
            className="button button-error button-sm"
            onClick={() => handleReject(row)}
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
        <p className="page-description">Review and approve leave requests requiring your action</p>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Approval Level</label>
          <select
            className="select"
            value={filters.approval_level || ''}
            onChange={(e) => handleFilterChange('approval_level', e.target.value)}
          >
            <option value="">All Levels</option>
            {APPROVAL_LEVEL_OPTIONS.map(level => (
              <option key={level} value={level}>{level}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Approver ID</label>
          <input
            className="input"
            type="text"
            placeholder="Filter by approver..."
            value={filters.approver_id || ''}
            onChange={(e) => handleFilterChange('approver_id', e.target.value)}
          />
        </div>
        <div className="filter-group">
          <label className="form-label">
            <input
              type="checkbox"
              className="checkbox"
              checked={filters.overdue_only || false}
              onChange={(e) => handleFilterChange('overdue_only', e.target.checked)}
            />
            Overdue Only
          </label>
        </div>
      </div>

      <div className="card">
        <DataTable
          data={approvals}
          columns={columns}
          loading={loading}
          emptyMessage="No pending approvals found"
        />
      </div>

      {error && <div className="toast toast-error">{error}</div>}
      {toast && <div className="toast toast-success">{toast}</div>}

      {showApprovalModal && selectedApproval && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Approve Leave Request</h2>
              <button className="modal-close" onClick={() => setShowApprovalModal(false)}>×</button>
            </div>
            <div style={{ marginBottom: '16px', padding: '12px', backgroundColor: 'var(--gray-50)', borderRadius: '6px' }}>
              <strong>{selectedApproval.employee_name}</strong> - {selectedApproval.leave_type} leave
              <br />
              <small>{selectedApproval.start_date} to {selectedApproval.end_date} ({selectedApproval.days_requested} days)</small>
            </div>
            <div className="form-group">
              <label className="form-label required">Approver ID</label>
              <input
                className="input"
                type="text"
                value={approvalForm.approver_id}
                onChange={(e) => setApprovalForm(prev => ({ ...prev, approver_id: e.target.value }))}
                placeholder="Enter your approver ID..."
              />
            </div>
            <div className="form-group">
              <label className="form-label">Comments</label>
              <textarea
                className="textarea"
                value={approvalForm.comments || ''}
                onChange={(e) => setApprovalForm(prev => ({ ...prev, comments: e.target.value }))}
                placeholder="Optional approval comments..."
              />
            </div>
            <div className="modal-actions">
              <button className="button button-secondary" onClick={() => setShowApprovalModal(false)}>
                Cancel
              </button>
              <button 
                className="button button-success" 
                onClick={submitApproval}
                disabled={submitting || !approvalForm.approver_id}
              >
                {submitting ? 'Approving...' : 'Approve Request'}
              </button>
            </div>
          </div>
        </div>
      )}

      {showRejectModal && selectedApproval && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Reject Leave Request</h2>
              <button className="modal-close" onClick={() => setShowRejectModal(false)}>×</button>
            </div>
            <div style={{ marginBottom: '16px', padding: '12px', backgroundColor: 'var(--gray-50)', borderRadius: '6px' }}>
              <strong>{selectedApproval.employee_name}</strong> - {selectedApproval.leave_type} leave
              <br />
              <small>{selectedApproval.start_date} to {selectedApproval.end_date} ({selectedApproval.days_requested} days)</small>
            </div>
            <div className="form-group">
              <label className="form-label required">Approver ID</label>
              <input
                className="input"
                type="text"
                value={rejectionForm.approver_id}
                onChange={(e) => setRejectionForm(prev => ({ ...prev, approver_id: e.target.value }))}
                placeholder="Enter your approver ID..."
              />
            </div>
            <div className="form-group">
              <label className="form-label required">Rejection Reason</label>
              <textarea
                className="textarea"
                value={rejectionForm.reason}
                onChange={(e) => setRejectionForm(prev => ({ ...prev, reason: e.target.value }))}
                placeholder="Please provide detailed reason for rejection..."
                style={{ minHeight: '120px' }}
              />
            </div>
            <div className="modal-actions">
              <button className="button button-secondary" onClick={() => setShowRejectModal(false)}>
                Cancel
              </button>
              <button 
                className="button button-error" 
                onClick={submitRejection}
                disabled={submitting || !rejectionForm.approver_id || !rejectionForm.reason}
              >
                {submitting ? 'Rejecting...' : 'Reject Request'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}