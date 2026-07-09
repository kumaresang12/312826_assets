import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_approvals, approve_workflow, get_candidates } from '../api-client'
import type { ApprovalResponse, CandidateResponse } from '../types'

export default function ApprovePage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [approval, setApproval] = useState<ApprovalResponse | null>(null)
  const [candidate, setCandidate] = useState<CandidateResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [form, setForm] = useState({ comments: '' })
  const [toast, setToast] = useState<string | null>(null)

  useEffect(() => {
    if (id) {
      loadApproval()
    }
  }, [id])

  const loadApproval = async () => {
    if (!id) return
    try {
      const response = await get_approvals({ candidate_id: id })
      if (response.items.length > 0) {
        const approvalItem = response.items[0]
        setApproval(approvalItem)
        
        const candidateResponse = await get_candidates({ search: approvalItem.candidate_id })
        if (candidateResponse.items.length > 0) {
          setCandidate(candidateResponse.items[0])
        }
      }
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!approval) return
    setSubmitting(true)
    try {
      await approve_workflow(approval.id, form)
      setToast('Workflow approved successfully')
      setTimeout(() => navigate('/approvals'), 1000)
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return <div>Loading...</div>
  }

  if (!approval) {
    return <div>Approval not found</div>
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Approve Workflow</h1>
        <p className="page-description">Review and approve workflow request</p>
      </div>

      <div className="card">
        <div style={{ padding: '1.5rem' }}>
          <div style={{ marginBottom: '2rem' }}>
            <h3>Approval Details</h3>
            <p><strong>Workflow Type:</strong> {approval.workflow_type.replace('_', ' ')}</p>
            <p><strong>Priority:</strong> 
              <span className={`status-pill priority-${approval.priority}`} style={{ marginLeft: '0.5rem' }}>
                {approval.priority}
              </span>
            </p>
            <p><strong>Status:</strong> 
              <span className={`status-pill status-${approval.status}`} style={{ marginLeft: '0.5rem' }}>
                {approval.status}
              </span>
            </p>
            {approval.due_date && (
              <p><strong>Due Date:</strong> {new Date(approval.due_date).toLocaleDateString()}</p>
            )}
            {candidate && (
              <p><strong>Candidate:</strong> {candidate.first_name} {candidate.last_name}</p>
            )}
          </div>

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">Approval Comments</label>
              <textarea
                className="form-textarea"
                value={form.comments}
                onChange={(e) => setForm(prev => ({ ...prev, comments: e.target.value }))}
                placeholder="Add approval comments..."
              />
            </div>
            <div className="actions">
              <button type="button" onClick={() => navigate('/approvals')} className="btn btn-secondary">
                Back
              </button>
              <button type="submit" disabled={submitting || approval.status !== 'pending'} className="btn btn-success">
                {submitting ? 'Approving...' : 'Approve Workflow'}
              </button>
            </div>
          </form>
        </div>
      </div>

      {toast && (
        <div className={`toast ${toast.includes('success') ? 'toast-success' : 'toast-error'}`}>
          {toast}
          <button onClick={() => setToast(null)} style={{ marginLeft: '1rem', background: 'none', border: 'none' }}>×</button>
        </div>
      )}
    </div>
  )
}