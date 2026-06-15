import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_approval, submit_approval_decision } from '../api-client'
import type { ApprovalResponse, ApprovalDecision, Decision } from '../types'
import { DECISION_OPTIONS } from '../types'
export default function DecidePage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [approval, setApproval] = useState<ApprovalResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState<ApprovalDecision>({ decision: 'approved' })
  const [saving, setSaving] = useState(false)
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null)
  useEffect(() => {
    const load = async () => {
      if (!id) return
      try {
        const a = await get_approval(id)
        setApproval(a)
      } catch (e) {
        setToast({ msg: (e as Error).message, type: 'error' })
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [id])
  const handleSubmit = async () => {
    if (!id) return
    setSaving(true)
    try {
      await submit_approval_decision(id, form)
      setToast({ msg: 'Decision submitted', type: 'success' })
      setTimeout(() => navigate('/approvals'), 1000)
    } catch (e) {
      setToast({ msg: (e as Error).message, type: 'error' })
    } finally {
      setSaving(false)
    }
  }
  const openDecisionModal = (decision: Decision) => {
    setForm({ decision, approved_amount: approval?.requested_amount, approved_rate: 12, approved_tenure: 12 })
    setShowModal(true)
  }
  const formatCurrency = (n: number | null) => n ? '₹' + n.toLocaleString('en-IN') : '-'
  const formatDate = (d: string | null) => d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '-'
  if (loading) return <div className="loading"><div className="spinner"></div></div>
  if (!approval) return <div className="empty-state"><p className="empty-state-text">Approval not found</p></div>
  const isPending = approval.status === 'pending'
  return (
    <div>
      <a className="back-link" onClick={() => navigate('/approvals')}>← Back to Approvals</a>
      <div className="page-header">
        <div>
          <h1 className="page-title">Approval Decision</h1>
          <p style={{ color: 'var(--text-muted)', marginTop: '0.25rem' }}>{approval.application_number}</p>
        </div>
        {isPending && (
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button className="btn btn-primary" onClick={() => openDecisionModal('approved')}>Approve</button>
            <button className="btn btn-danger" onClick={() => openDecisionModal('rejected')}>Reject</button>
            <button className="btn btn-secondary" onClick={() => navigate(`/approvals/${id}/escalate`)}>Escalate</button>
          </div>
        )}
      </div>
      <div className="detail-grid">
        <div className="card">
          <div className="card-header"><h3 className="card-title">Application Details</h3></div>
          <div style={{ padding: '1.5rem' }}>
            <div className="detail-row"><span className="detail-label">Customer</span><span className="detail-value">{approval.customer_name}</span></div>
            <div className="detail-row"><span className="detail-label">Requested Amount</span><span className="detail-value currency">{formatCurrency(approval.requested_amount)}</span></div>
            <div className="detail-row"><span className="detail-label">Approval Level</span><span className="detail-value">{approval.approval_level}</span></div>
            <div className="detail-row"><span className="detail-label">SLA Due</span><span className="detail-value">{formatDate(approval.sla_due_date)}</span></div>
            <div className="detail-row"><span className="detail-label">SLA Status</span><span className="detail-value"><span className={`sla-badge ${approval.sla_breached ? 'overdue' : 'on-track'}`}>{approval.sla_breached ? 'OVERDUE' : 'On Track'}</span></span></div>
          </div>
        </div>
        <div className="card">
          <div className="card-header"><h3 className="card-title">Decision Status</h3></div>
          <div style={{ padding: '1.5rem' }}>
            <div className="detail-row"><span className="detail-label">Current Status</span><span className="detail-value"><span className={`pill pill-${approval.status === 'approved' ? 'green' : approval.status === 'rejected' ? 'red' : approval.status === 'pending' ? 'yellow' : 'blue'}`}>{approval.status}</span></span></div>
            {approval.assigned_to_name && <div className="detail-row"><span className="detail-label">Assigned To</span><span className="detail-value">{approval.assigned_to_name}</span></div>}
            {approval.decided_at && <div className="detail-row"><span className="detail-label">Decided At</span><span className="detail-value">{formatDate(approval.decided_at)}</span></div>}
            {approval.decided_by_name && <div className="detail-row"><span className="detail-label">Decided By</span><span className="detail-value">{approval.decided_by_name}</span></div>}
            {approval.approved_amount && <div className="detail-row"><span className="detail-label">Approved Amount</span><span className="detail-value currency" style={{ color: 'var(--accent-green)' }}>{formatCurrency(approval.approved_amount)}</span></div>}
            {approval.approved_rate && <div className="detail-row"><span className="detail-label">Approved Rate</span><span className="detail-value">{approval.approved_rate}% p.a.</span></div>}
            {approval.rejection_reason && <div className="detail-row"><span className="detail-label">Rejection Reason</span><span className="detail-value" style={{ color: 'var(--accent-red)' }}>{approval.rejection_reason}</span></div>}
          </div>
        </div>
      </div>
      <div style={{ marginTop: '1.5rem' }}>
        <button className="btn btn-secondary" onClick={() => navigate(`/applications/${approval.application_id}`)}>View Full Application →</button>
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{form.decision === 'approved' ? 'Approve Application' : form.decision === 'rejected' ? 'Reject Application' : 'Conditional Approval'}</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Decision</label>
                <select className="form-input" value={form.decision} onChange={e => setForm(f => ({ ...f, decision: e.target.value as Decision }))}>
                  {DECISION_OPTIONS.map(d => <option key={d} value={d}>{d}</option>)}
                </select>
              </div>
              {form.decision !== 'rejected' && (
                <>
                  <div className="form-group">
                    <label className="form-label">Approved Amount (₹)</label>
                    <input type="number" className="form-input" value={form.approved_amount ?? ''} onChange={e => setForm(f => ({ ...f, approved_amount: Number(e.target.value) }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Approved Rate (%)</label>
                    <input type="number" step="0.1" className="form-input" value={form.approved_rate ?? ''} onChange={e => setForm(f => ({ ...f, approved_rate: Number(e.target.value) }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Approved Tenure (Months)</label>
                    <input type="number" className="form-input" value={form.approved_tenure ?? ''} onChange={e => setForm(f => ({ ...f, approved_tenure: Number(e.target.value) }))} />
                  </div>
                </>
              )}
              {form.decision === 'rejected' && (
                <div className="form-group">
                  <label className="form-label required">Rejection Reason</label>
                  <textarea className="form-input" value={form.rejection_reason ?? ''} onChange={e => setForm(f => ({ ...f, rejection_reason: e.target.value }))} />
                </div>
              )}
              <div className="form-group">
                <label className="form-label">Decision Notes</label>
                <textarea className="form-input" value={form.decision_notes ?? ''} onChange={e => setForm(f => ({ ...f, decision_notes: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" disabled={saving || (form.decision === 'rejected' && !form.rejection_reason)} onClick={handleSubmit}>{saving ? 'Submitting...' : 'Submit Decision'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`} onClick={() => setToast(null)}>{toast.msg}</div>}
    </div>
  )
}