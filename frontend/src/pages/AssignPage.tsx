import { useParams, useNavigate } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { get_approval, assign_approval } from '../api-client'
import type { ApprovalResponse } from '../types'
export default function AssignPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [approval, setApproval] = useState<ApprovalResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [assignee, setAssignee] = useState('')
  const [submitting, setSubmitting] = useState(false)
  useEffect(() => {
    const load = async () => {
      if (!id) return
      try {
        const data = await get_approval(id)
        setApproval(data)
      } catch (e) {
        setError((e as Error).message)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [id])
  const handleAssign = async () => {
    if (!id || !assignee) return
    setSubmitting(true)
    try {
      await assign_approval(id, { assigned_to: assignee })
      navigate('/approvals')
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setSubmitting(false)
    }
  }
  if (loading) return <div className="loading">Loading...</div>
  if (error) return <div className="error">{error}</div>
  if (!approval) return <div className="error">Approval not found</div>
  return (
    <div className="page">
      <div className="page-header">
        <button className="btn btn-secondary" onClick={() => navigate(-1)}>Back</button>
        <h1>Assign Approval</h1>
      </div>
      <div className="card">
        <p><strong>Application ID:</strong> {approval.application_id}</p>
        <p><strong>Status:</strong> {approval.status}</p>
        <div className="form-group">
          <label>Assignee ID</label>
          <input type="text" value={assignee} onChange={e => setAssignee(e.target.value)} placeholder="Enter assignee ID" />
        </div>
        <button className="btn btn-primary" onClick={handleAssign} disabled={submitting || !assignee}>
          {submitting ? 'Assigning...' : 'Assign'}
        </button>
      </div>
    </div>
  )
}