import React, { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_leave_request, reject_leave_request } from '../api-client'
import type { LeaveRequestResponse, RejectionRequest } from '../types'

export default function RejectPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [request, setRequest] = useState<LeaveRequestResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [form, setForm] = useState<RejectionRequest>({
    approver_id: '',
    reason: ''
  })
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    const loadRequest = async () => {
      if (!id) return
      try {
        setLoading(true)
        const requestData = await get_leave_request(id)
        setRequest(requestData)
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

  const handleReject = async () => {
    if (!id) return
    try {
      setSubmitting(true)
      await reject_leave_request(id, form)
      setToast('Leave request rejected successfully')
      navigate('/approvals')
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
        <h1 className="page-title">Reject Leave Request</h1>
        <p className="page-description">{request.employee_name} - {request.leave_type} Leave</p>
      </div>

      <div className="card" style={{ marginBottom: '24px' }}>
        <h3 style={{ marginBottom: '16px' }}>Request Summary</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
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
            <div className="form-label">Duration</div>
            <div>{new Date(request.start_date).toLocaleDateString()} - {new Date(request.end_date).toLocaleDateString()}</div>
          </div>
          <div>
            <div className="form-label">Days</div>
            <div>{request.days_requested}</div>
          </div>
          <div>
            <div className="form-label">Status</div>
            <span className={`badge ${getStatusBadgeClass(request.status)}`}>
              {request.status}
            </span>
          </div>
        </div>
        
        <div style={{ marginTop: '16px' }}>
          <div className="form-label">Reason</div>
          <p style={{ padding: '12px', backgroundColor: 'var(--gray-50)', borderRadius: '6px' }}>
            {request.reason}
          </p>
        </div>
      </div>

      <div className="card">
        <h3 style={{ marginBottom: '16px' }}>Rejection Details</h3>
        <div className="form-group">
          <label className="form-label required">Approver ID</label>
          <input
            className="input"
            type="text"
            value={form.approver_id}
            onChange={(e) => setForm(prev => ({ ...prev, approver_id: e.target.value }))}
            placeholder="Enter your approver ID..."
          />
        </div>
        <div className="form-group">
          <label className="form-label required">Rejection Reason</label>
          <textarea
            className="textarea"
            value={form.reason}
            onChange={(e) => setForm(prev => ({ ...prev, reason: e.target.value }))}
            placeholder="Please provide detailed reason for rejection..."
            style={{ minHeight: '120px' }}
          />
        </div>
      </div>

      <div style={{ marginTop: '24px', display: 'flex', gap: '12px' }}>
        <button 
          className="button button-secondary"
          onClick={() => navigate(-1)}
        >
          ← Back
        </button>
        <button 
          className="button button-error"
          onClick={handleReject}
          disabled={submitting || !form.approver_id || !form.reason}
        >
          {submitting ? 'Rejecting...' : 'Reject Request'}
        </button>
      </div>

      {toast && <div className="toast toast-success">{toast}</div>}
    </div>
  )
}