import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import DataTable, { Column } from '../components/DataTable'
import { get_approvals, approve_request, reject_request } from '../api-client'
import type { 
  ApprovalResponse, 
  ApprovalListParams,
  ApprovalDecision,
  ApprovalStatus,
  ApprovalTier
} from '../types'
import { 
  APPROVAL_STATUS_OPTIONS, 
  APPROVAL_TIER_OPTIONS 
} from '../types'

function ApprovalsPage() {
  const navigate = useNavigate()
  const [approvals, setApprovals] = useState<ApprovalResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState<ApprovalListParams>({})
  const [showDecisionModal, setShowDecisionModal] = useState(false)
  const [decisionType, setDecisionType] = useState<'approve' | 'reject'>('approve')
  const [selectedApproval, setSelectedApproval] = useState<ApprovalResponse | null>(null)
  const [comments, setComments] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

  useEffect(() => {
    loadData()
  }, [])

  useEffect(() => {
    loadData()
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
      const data = await get_approvals(filters)
      setApprovals(data.items)
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleDecision = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedApproval) return
    
    try {
      setSubmitting(true)
      const decision: ApprovalDecision = { comments }
      
      let updated: ApprovalResponse
      if (decisionType === 'approve') {
        updated = await approve_request(selectedApproval.id, decision)
      } else {
        updated = await reject_request(selectedApproval.id, decision)
      }
      
      setApprovals(approvals.map(a => a.id === updated.id ? updated : a))
      setShowDecisionModal(false)
      setComments('')
      setSelectedApproval(null)
      setToast(`Request ${decisionType}d successfully`)
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  const openDecisionModal = (approval: ApprovalResponse, type: 'approve' | 'reject') => {
    setSelectedApproval(approval)
    setDecisionType(type)
    setComments('')
    setShowDecisionModal(true)
  }

  const columns: Column<ApprovalResponse>[] = [
    { key: 'purchase_request_id', header: 'PR ID' },
    { 
      key: 'approval_tier', 
      header: 'Tier',
      render: (value) => <span className={`tier-badge tier-${String(value)}`}>{String(value)}</span>
    },
    { 
      key: 'status', 
      header: 'Status',
      render: (value) => <span className={`status-pill status-${String(value)}`}>{String(value)}</span>
    },
    { 
      key: 'created_at', 
      header: 'Created',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    { 
      key: 'escalation_date', 
      header: 'Escalation Date',
      render: (value) => value ? new Date(String(value)).toLocaleDateString() : '-'
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="action-buttons">
          <button onClick={() => navigate(`/approvals/${row.id}`)} className="btn btn-sm btn-secondary">
            View Details
          </button>
          {row.status === 'pending' && (
            <>
              <button onClick={() => openDecisionModal(row, 'approve')} className="btn btn-sm btn-success">
                Approve
              </button>
              <button onClick={() => openDecisionModal(row, 'reject')} className="btn btn-sm btn-error">
                Reject
              </button>
            </>
          )}
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">My Approvals</h1>
        <div className="page-actions">
          <button onClick={loadData} className="btn btn-secondary">
            Refresh
          </button>
        </div>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select 
            className="select"
            value={filters.status || ''}
            onChange={(e) => setFilters({...filters, status: e.target.value as ApprovalStatus || undefined})}
          >
            <option value="">All</option>
            {APPROVAL_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Tier</label>
          <select 
            className="select"
            value={filters.approval_tier || ''}
            onChange={(e) => setFilters({...filters, approval_tier: e.target.value as ApprovalTier || undefined})}
          >
            <option value="">All</option>
            {APPROVAL_TIER_OPTIONS.map(tier => (
              <option key={tier} value={tier}>{tier}</option>
            ))}
          </select>
        </div>
      </div>

      <DataTable data={approvals} columns={columns} loading={loading} />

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

export default ApprovalsPage