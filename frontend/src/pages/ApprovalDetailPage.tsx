import React, { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_approval, approve_request, reject_request } from '../api-client'
import type { 
  ApprovalResponse,
  ApprovalDecision
} from '../types'

function ApprovalDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [approval, setApproval] = useState<ApprovalResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [showDecisionModal, setShowDecisionModal] = useState(false)
  const [decisionType, setDecisionType] = useState<'approve' | 'reject'>('approve')
  const [comments, setComments] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

  useEffect(() => {
    if (id) {
      loadApproval()
    }
  }, [id])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const loadApproval = async () => {
    if (!id) return
    try {
      setLoading(true)
      const data = await get_approval(id)
      setApproval(data)
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleDecision = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!approval) return
    
    try {
      setSubmitting(true)
      const decision: ApprovalDecision = { comments }
      
      let updated: ApprovalResponse
      if (decisionType === 'approve') {
        updated = await approve_request(approval.id, decision)
      } else {
        updated = await reject_request(approval.id, decision)
      }
      
      setApproval(updated)
      setShowDecisionModal(false)
      setComments('')
      setToast(`Request ${decisionType}d successfully`)
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  const openDecisionModal = (type: 'approve' | 'reject') => {
    setDecisionType(type)
    setComments('')
    setShowDecisionModal(true)
  }

  if (loading) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Approval Details</h1>
        </div>
        <div className="detail-grid">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="card detail-card">
              <div className="loading-skeleton" style={{ height: '12px', width: '80px', marginBottom: '4px' }}></div>
              <div className="loading-skeleton" style={{ height: '16px', width: '120px' }}></div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  if (!approval) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Approval Not Found</h1>
        </div>
        <div className="empty-state">
          <div className="empty-state-title">Approval not found</div>
          <div className="empty-state-text">The approval task you're looking for doesn't exist.</div>
          <button onClick={() => navigate('/approvals')} className="btn btn-primary">
            Back to Approvals
          </button>
        </div>
      </div>
    )
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Approval Details</h1>
        <div className="page-actions">
          <button onClick={() => navigate(-1)} className="btn btn-secondary">
            Back
          </button>
          {approval.status === 'pending' && (
            <>
              <button onClick={() => openDecisionModal('approve')} className="btn btn-success">
                Approve
              </button>
              <button onClick={() => openDecisionModal('reject')} className="btn btn-error">
                Reject
              </button>
            </>
          )}
        </div>
      </div>

      <div className="detail-grid">
        <div className="card detail-card">
          <div className="detail-label">Approval ID</div>
          <div className="detail-value">{approval.id}</div>
        </div>
        <div className="card detail-card">
          <div className="detail-label">Purchase Request ID</div>
          <div className="detail-value">{approval.purchase_request_id}</div>
        </div>
        <div className="card detail-card">
          <div className="detail-label">Approver ID</div>
          <div className="detail-value">{approval.approver_id}</div>
        </div>
        <div className="card detail-card">
          <div className="detail-label">Approval Tier</div>
          <div className="detail-value">
            <span className={`tier-badge tier-${approval.approval_tier}`}>{approval.approval_tier}</span>
          </div>
        </div>
        <div className="card detail-card">
          <div className="detail-label">Status</div>
          <div className="detail-value">
            <span className={`status-pill status-${approval.status}`}>{approval.status}</span>
          </div>
        </div>
        <div className="card detail-card">
          <div className="detail-label">Decision Date</div>
          <div className="detail-value">
            {approval.decision_date ? new Date(approval.decision_date).toLocaleDateString() : '-'}
          </div>
        </div>
        <div className="card detail-card">
          <div className="detail-label">Escalation Date</div>
          <div className="detail-value">
            {approval.escalation_date ? new Date(approval.escalation_date).toLocaleDateString() : '-'}
          </div>
        </div>
        <div className="card detail-card">
          <div className="detail-label">Created At</div>
          <div className="detail-value">{new Date(approval.created_at).toLocaleDateString()}</div>
        </div>
      </div>

      {approval.comments && (
        <div className="card" style={{ marginTop: '24px' }}>
          <div style={{ padding: '20px' }}>
            <div className="detail-label">Comments</div>
            <div className="detail-value" style={{ marginTop: '8px' }}>{approval.comments}</div>
          </div>
        </div>
      )}

      {showDecisionModal && (
        <div className="modal-overlay" onClick={() => setShowDecisionModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">
                {decisionType === 'approve' ? 'Approve Request' : 'Reject Request'}
              </h2>
            </div>
            <form onSubmit={handleDecision}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Comments</label>
                  <textarea
                    className="textarea"
                    value={comments}
                    onChange={(e) => setComments(e.target.value)}
                    required
                    rows={4}
                    placeholder="Please provide your decision comments..."
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" onClick={() => setShowDecisionModal(false)} className="btn btn-secondary">
                  Cancel
                </button>
                <button 
                  type="submit" 
                  disabled={submitting}
                  className={`btn ${decisionType === 'approve' ? 'btn-success' : 'btn-error'}`}
                >
                  {submitting ? 'Processing...' : (decisionType === 'approve' ? 'Approve' : 'Reject')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  )
}

export default ApprovalDetailPage