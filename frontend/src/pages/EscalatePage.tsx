import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_approval, escalate_approval } from '../api-client'
import type { ApprovalResponse, EscalateApproval } from '../types'
export default function EscalatePage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [approval, setApproval] = useState<ApprovalResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [form, setForm] = useState<EscalateApproval>({ escalation_reason: '' })
  const [saving, setSaving] = useState(false)
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null)
  useEffect(() => {
    const load = async () => {
      if (!id) return
      try { setApproval(await get_approval(id)) } catch (e) { setToast({ msg: (e as Error).message, type: 'error' }) } finally { setLoading(false) }
    }
    load()
  }, [id])
  const handleEscalate = async () => {
    if (!id) return
    setSaving(true)
    try {
      await escalate_approval(id, form)
      setToast({ msg: 'Approval escalated', type: 'success' })
      setTimeout(() => navigate('/approvals'), 1000)
    } catch (e) {
      setToast({ msg: (e as Error).message, type: 'error' })
    } finally {
      setSaving(false)
    }
  }
  if (loading) return <div className="loading"><div className="spinner"></div></div>
  if (!approval) return <div className="empty-state"><p className="empty-state-text">Approval not found</p></div>
  return (
    <div>
      {toast && <div className={`toast toast-${toast.type}`}>{toast.msg}</div>}
      <a className="back-link" onClick={() => navigate(`/approvals/${id}`)}>← Back to Approval</a>
      <div className="page-header"><h1 className="page-title">Escalate Approval</h1></div>
      <div className="card" style={{ maxWidth: '600px' }}>
        <div className="card-header"><h3 className="card-title">{approval.application_number}</h3></div>
        <div style={{ padding: '1.5rem' }}>
          <div className="form-group">
            <label className="form-label required">Escalation Reason</label>
            <textarea className="form-input" rows={4} value={form.escalation_reason} onChange={e => setForm({ ...form, escalation_reason: e.target.value })} placeholder="Enter reason for escalation..." />
          </div>
          <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem' }}>
            <button className="btn btn-secondary" onClick={() => navigate(`/approvals/${id}`)}>Cancel</button>
            <button className="btn btn-primary" onClick={handleEscalate} disabled={saving || !form.escalation_reason.trim()}>{saving ? 'Escalating...' : 'Escalate Approval'}</button>
          </div>
        </div>
      </div>
    </div>
  )
}