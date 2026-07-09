import { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { get_approvals, approve_workflow, reject_workflow, get_candidates } from '../api-client'
import type { ApprovalResponse, ApprovalListParams, CandidateResponse } from '../types'
import { APPROVAL_STATUS_OPTIONS, WORKFLOW_TYPE_OPTIONS } from '../types'

export default function ApprovalsPage() {
  const [approvals, setApprovals] = useState<ApprovalResponse[]>([])
  const [candidates, setCandidates] = useState<CandidateResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState<ApprovalListParams>({})
  const [showApproveModal, setShowApproveModal] = useState(false)
  const [showRejectModal, setShowRejectModal] = useState(false)
  const [selectedApproval, setSelectedApproval] = useState<ApprovalResponse | null>(null)
  const [approveForm, setApproveForm] = useState({ comments: '' })
  const [rejectForm, setRejectForm] = useState({ rejection_reason: '', comments: '' })
  const [toast, setToast] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const loadApprovals = async (params: ApprovalListParams = {}) => {
    try {
      setLoading(true)
      const response = await get_approvals(params)
      setApprovals(response.items)
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadCandidates = async () => {
    try {
      const response = await get_candidates()
      setCandidates(response.items)
    } catch (error) {
      console.error('Failed to load candidates:', error)
    }
  }

  useEffect(() => {
    loadApprovals(filters)
  }, [filters])

  useEffect(() => {
    loadCandidates()
  }, [])

  const handleFilterChange = (key: keyof ApprovalListParams, value: string) => {
    setFilters(prev => ({
      ...prev,
      [key]: value === '' ? undefined : value
    }))
  }

  const handleApprove = (approval: ApprovalResponse) => {
    setSelectedApproval(approval)
    setApproveForm({ comments: '' })
    setShowApproveModal(true)
  }

  const handleReject = (approval: ApprovalResponse) => {
    setSelectedApproval(approval)
    setRejectForm({ rejection_reason: '', comments: '' })
    setShowRejectModal(true)
  }

  const handleApproveSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedApproval) return
    setSubmitting(true)
    try {
      const updated = await approve_workflow(selectedApproval.id, approveForm)
      setApprovals(prev => prev.map(a => a.id === updated.id ? updated : a))
      setShowApproveModal(false)
      setSelectedApproval(null)
      setToast('Workflow approved successfully')
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleRejectSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedApproval) return
    setSubmitting(true)
    try {
      const updated = await reject_workflow(selectedApproval.id, rejectForm)
      setApprovals(prev => prev.map(a => a.id === updated.id ? updated : a))
      setShowRejectModal(false)
      setSelectedApproval(null)
      setToast('Workflow rejected')
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  const getCandidateName = (candidateId: string) => {
    const candidate = candidates.find(c => c.id === candidateId)
    return candidate ? `${candidate.first_name} ${candidate.last_name}` : 'Unknown'
  }

  const columns: Column<ApprovalResponse>[] = [
    {
      key: 'candidate_id',
      header: 'Candidate',
      render: (value) => getCandidateName(value as string)
    },
    {
      key: 'workflow_type',
      header: 'Workflow',
      render: (value) => (value as string).replace('_', ' ')
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => (
        <span className={`status-pill status-${value}`}>
          {value as string}
        </span>
      )
    },
    {
      key: 'priority',
      header: 'Priority',
      render: (value) => (
        <span className={`status-pill priority-${value}`}>
          {value as string}
        </span>
      )
    },
    { key: 'assigned_to', header: 'Assigned To' },
    {
      key: 'due_date',
      header: 'Due Date',
      render: (value) => value ? new Date(value as string).toLocaleDateString() : 'N/A'
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => new Date(value as string).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          {row.status === 'pending' && (
            <>
              <button onClick={() => handleApprove(row)} className="btn btn-sm btn-success">
                Approve
              </button>
              <button onClick={() => handleReject(row)} className="btn btn-sm btn-error">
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
        <h1 className="page-title">Approvals</h1>
        <p className="page-description">HR approval workflow dashboard</p>
      </div>

      <div className="card">
        <div className="filters">
          <div className="filter-group">
            <label className="filter-label">Status</label>
            <select
              className="select"
              value={filters.status || ''}
              onChange={(e) => handleFilterChange('status', e.target.value)}
            >
              <option value="">All statuses</option>
              {APPROVAL_STATUS_OPTIONS.map(status => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </div>
          <div className="filter-group">
            <label className="filter-label">Workflow Type</label>
            <select
              className="select"
              value={filters.assigned_to || ''}
              onChange={(e) => handleFilterChange('assigned_to', e.target.value)}
            >
              <option value="">All types</option>
              {WORKFLOW_TYPE_OPTIONS.map(type => (
                <option key={type} value={type}>{type.replace('_', ' ')}</option>
              ))}
            </select>
          </div>
          <button onClick={() => loadApprovals(filters)} className="btn btn-secondary">
            Refresh
          </button>
        </div>
        <DataTable data={approvals} columns={columns} loading={loading} />
      </div>

      {showApproveModal && selectedApproval && (
        <div className="modal-overlay" onClick={() => setShowApproveModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Approve Workflow</h2>
            </div>
            <form onSubmit={handleApproveSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Workflow</label>
                  <p>{selectedApproval.workflow_type.replace('_', ' ')}</p>
                </div>
                <div className="form-group">
                  <label className="form-label">Candidate</label>
                  <p>{getCandidateName(selectedApproval.candidate_id)}</p>
                </div>
                <div className="form-group">
                  <label className="form-label">Comments</label>
                  <textarea
                    className="form-textarea"
                    value={approveForm.comments}
                    onChange={(e) => setApproveForm(prev => ({ ...prev, comments: e.target.value }))}
                    placeholder="Add approval comments..."
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" onClick={() => setShowApproveModal(false)} className="btn btn-secondary">
                  Cancel
                </button>
                <button type="submit" disabled={submitting} className="btn btn-success">
                  {submitting ? 'Approving...' : 'Approve'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showRejectModal && selectedApproval && (
        <div className="modal-overlay" onClick={() => setShowRejectModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Reject Workflow</h2>
            </div>
            <form onSubmit={handleRejectSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Workflow</label>
                  <p>{selectedApproval.workflow_type.replace('_', ' ')}</p>
                </div>
                <div className="form-group">
                  <label className="form-label">Candidate</label>
                  <p>{getCandidateName(selectedApproval.candidate_id)}</p>
                </div>
                <div className="form-group">
                  <label className="form-label">Rejection Reason <span className="form-required">*</span></label>
                  <input
                    type="text"
                    className="form-input"
                    value={rejectForm.rejection_reason}
                    onChange={(e) => setRejectForm(prev => ({ ...prev, rejection_reason: e.target.value }))}
                    placeholder="Enter rejection reason..."
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Comments</label>
                  <textarea
                    className="form-textarea"
                    value={rejectForm.comments}
                    onChange={(e) => setRejectForm(prev => ({ ...prev, comments: e.target.value }))}
                    placeholder="Add additional comments..."
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" onClick={() => setShowRejectModal(false)} className="btn btn-secondary">
                  Cancel
                </button>
                <button type="submit" disabled={submitting} className="btn btn-error">
                  {submitting ? 'Rejecting...' : 'Reject'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('success') ? 'toast-success' : 'toast-error'}`}>
          {toast}
          <button onClick={() => setToast(null)} style={{ marginLeft: '1rem', background: 'none', border: 'none' }}>×</button>
        </div>
      )}
    </div>
  )
}