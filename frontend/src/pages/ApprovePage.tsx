import React, { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_leave_request, approve_leave_request, update_leave_request } from '../api-client'
import type { LeaveRequestResponse, LeaveRequestRequest, ApprovalRequest } from '../types'
import { LEAVE_TYPE_OPTIONS } from '../types'

export default function ApprovePage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [request, setRequest] = useState<LeaveRequestResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [showApprovalModal, setShowApprovalModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [approvalForm, setApprovalForm] = useState<ApprovalRequest>({
    approver_id: '',
    comments: ''
  })
  const [editForm, setEditForm] = useState<LeaveRequestRequest>({
    employee_id: '',
    leave_type: 'annual',
    start_date: '',
    end_date: '',
    reason: '',
    half_day: false
  })
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    const loadRequest = async () => {
      if (!id) return
      try {
        setLoading(true)
        const requestData = await get_leave_request(id)
        setRequest(requestData)
        setEditForm({
          employee_id: requestData.employee_id,
          leave_type: requestData.leave_type,
          start_date: requestData.start_date,
          end_date: requestData.end_date,
          reason: requestData.reason,
          comments: requestData.comments,
          half_day: requestData.half_day || false,
          return_to_work_plan: requestData.return_to_work_plan
        })
        setError(null)
      } catch (err) {
        setError((err as Error).message)
      } finally {
        setLoading(false)
      }
    }
    loadRequest()
  }, [id])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleApprove = async () => {
    if (!id) return
    try {
      setSubmitting(true)
      await approve_leave_request(id, approvalForm)
      setToast('Leave request approved successfully')
      setShowApprovalModal(false)
      navigate('/approvals')
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleEdit = async () => {
    if (!id) return
    try {
      setSubmitting(true)
      const updatedRequest = await update_leave_request(id, editForm)
      setRequest(updatedRequest)
      setToast('Leave request updated successfully')
      setShowEditModal(false)
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case 'pending': return 'badge-pending'
      case 'approved': return 'badge-approved'
      case 'rejected': return 'badge-rejected'
      case 'cancelled': return 'badge-cancelled'
      default: return 'badge-cancelled'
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

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="card">
        <div className="toast toast-error">{error}</div>
      </div>
    )
  }

  if (!request) {
    return (
      <div className="card">
        <div className="empty-state">Leave request not found</div>
      </div>
    )
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Leave Request Details</h1>
        <p className="page-description">{request.employee_name} - {request.leave_type} Leave</p>
      </div>

      <div className="card">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '24px' }}>
          <div>
            <h3 style={{ marginBottom: '16px' }}>Request Information</h3>
            <div style={{ display: 'grid', gap: '12px' }}>
              <div>
                <div className="form-label">Employee</div>
                <div>{request.employee_name}</div>
              </div>
              <div>
                <div className="form-label">Leave Type</div>
                <span className={`badge ${getLeaveTypeBadgeClass(request.leave_type)}`}>
                  {request.leave_type}
                </span>
              </div>
              <div>
                <div className="form-label">Status</div>
                <span className={`badge ${getStatusBadgeClass(request.status)}`}>
                  {request.status}
                </span>
              </div>
              <div>
                <div className="form-label">Half Day</div>
                <div>{request.half_day ? 'Yes' : 'No'}</div>
              </div>
            </div>
          </div>

          <div>
            <h3 style={{ marginBottom: '16px' }}>Dates & Duration</h3>
            <div style={{ display: 'grid', gap: '12px' }}>
              <div>
                <div className="form-label">Start Date</div>
                <div>{new Date(request.start_date).toLocaleDateString()}</div>
              </div>
              <div>
                <div className="form-label">End Date</div>
                <div>{new Date(request.end_date).toLocaleDateString()}</div>
              </div>
              <div>
                <div className="form-label">Days Requested</div>
                <div>{request.days_requested}</div>
              </div>
              <div>
                <div className="form-label">Submitted</div>
                <div>{new Date(request.created_at).toLocaleDateString()}</div>
              </div>
            </div>
          </div>
        </div>

        <div style={{ marginTop: '24px' }}>
          <h3 style={{ marginBottom: '12px' }}>Reason</h3>
          <p style={{ padding: '12px', backgroundColor: 'var(--gray-50)', borderRadius: '6px' }}>
            {request.reason}
          </p>
        </div>

        {request.comments && (
          <div style={{ marginTop: '16px' }}>
            <h3 style={{ marginBottom: '12px' }}>Comments</h3>
            <p style={{ padding: '12px', backgroundColor: 'var(--gray-50)', borderRadius: '6px' }}>
              {request.comments}
            </p>
          </div>
        )}

        {request.return_to_work_plan && (
          <div style={{ marginTop: '16px' }}>
            <h3 style={{ marginBottom: '12px' }}>Return to Work Plan</h3>
            <p style={{ padding: '12px', backgroundColor: 'var(--gray-50)', borderRadius: '6px' }}>
              {request.return_to_work_plan}
            </p>
          </div>
        )}

        {request.approved_by && (
          <div style={{ marginTop: '16px' }}>
            <h3 style={{ marginBottom: '12px' }}>Approval Information</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px' }}>
              <div>
                <div className="form-label">Approved By</div>
                <div>{request.approved_by}</div>
              </div>
              {request.approved_at && (
                <div>
                  <div className="form-label">Approved At</div>
                  <div>{new Date(request.approved_at).toLocaleDateString()}</div>
                </div>
              )}
            </div>
          </div>
        )}

        {request.rejection_reason && (
          <div style={{ marginTop: '16px' }}>
            <h3 style={{ marginBottom: '12px' }}>Rejection Reason</h3>
            <p style={{ padding: '12px', backgroundColor: '#fee2e2', borderRadius: '6px', color: 'var(--error)' }}>
              {request.rejection_reason}
            </p>
          </div>
        )}
      </div>

      <div style={{ marginTop: '24px', display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
        <button 
          className="button button-secondary"
          onClick={() => navigate(-1)}
        >
          ← Back
        </button>
        
        {request.status === 'pending' && (
          <>
            <button 
              className="button button-success"
              onClick={() => setShowApprovalModal(true)}
            >
              Approve
            </button>
            <button 
              className="button button-error"
              onClick={() => navigate(`/requests/${request.id}/reject`)}
            >
              Reject
            </button>
            <button 
              className="button button-primary"
              onClick={() => setShowEditModal(true)}
            >
              Edit
            </button>
          </>
        )}
      </div>

      {toast && <div className="toast toast-success">{toast}</div>}

      {showApprovalModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Approve Leave Request</h2>
              <button className="modal-close" onClick={() => setShowApprovalModal(false)}>×</button>
            </div>
            <div className="form-group">
              <label className="form-label required">Approver ID</label>
              <input
                className="input"
                type="text"
                value={approvalForm.approver_id}
                onChange={(e) => setApprovalForm(prev => ({ ...prev, approver_id: e.target.value }))}
                placeholder="Enter approver ID..."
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
                onClick={handleApprove}
                disabled={submitting || !approvalForm.approver_id}
              >
                {submitting ? 'Approving...' : 'Approve Request'}
              </button>
            </div>
          </div>
        </div>
      )}

      {showEditModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Edit Leave Request</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <div className="form-group">
              <label className="form-label required">Leave Type</label>
              <select
                className="select"
                value={editForm.leave_type}
                onChange={(e) => setEditForm(prev => ({ ...prev, leave_type: e.target.value as any }))}
              >
                {LEAVE_TYPE_OPTIONS.map(type => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label required">Start Date</label>
              <input
                className="input"
                type="date"
                value={editForm.start_date}
                onChange={(e) => setEditForm(prev => ({ ...prev, start_date: e.target.value }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label required">End Date</label>
              <input
                className="input"
                type="date"
                value={editForm.end_date}
                onChange={(e) => setEditForm(prev => ({ ...prev, end_date: e.target.value }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label">
                <input
                  type="checkbox"
                  className="checkbox"
                  checked={editForm.half_day}
                  onChange={(e) => setEditForm(prev => ({ ...prev, half_day: e.target.checked }))}
                />
                Half Day
              </label>
            </div>
            <div className="form-group">
              <label className="form-label required">Reason</label>
              <textarea
                className="textarea"
                value={editForm.reason}
                onChange={(e) => setEditForm(prev => ({ ...prev, reason: e.target.value }))}
                placeholder="Please provide reason for leave..."
              />
            </div>
            <div className="form-group">
              <label className="form-label">Comments</label>
              <textarea
                className="textarea"
                value={editForm.comments || ''}
                onChange={(e) => setEditForm(prev => ({ ...prev, comments: e.target.value }))}
                placeholder="Additional comments..."
              />
            </div>
            <div className="modal-actions">
              <button className="button button-secondary" onClick={() => setShowEditModal(false)}>
                Cancel
              </button>
              <button 
                className="button button-primary" 
                onClick={handleEdit}
                disabled={submitting}
              >
                {submitting ? 'Updating...' : 'Update Request'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}