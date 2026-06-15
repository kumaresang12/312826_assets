import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_loan_application, list_application_documents, upload_application_document, delete_application_document, create_risk_assessment, list_risk_assessments } from '../api-client'
import type { LoanApplicationResponse, DocumentResponse, DocumentCreate, RiskAssessmentResponse } from '../types'
import { DOCUMENT_TYPE_OPTIONS } from '../types'
export default function DocumentsPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [app, setApp] = useState<LoanApplicationResponse | null>(null)
  const [docs, setDocs] = useState<DocumentResponse[]>([])
  const [risk, setRisk] = useState<RiskAssessmentResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [showDocModal, setShowDocModal] = useState(false)
  const [docForm, setDocForm] = useState<DocumentCreate>({ document_type: 'pan_card', file_name: '', file_url: '', file_size: 1024 })
  const [saving, setSaving] = useState(false)
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null)
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({ details: true, documents: true, risk: false })
  useEffect(() => {
    const load = async () => {
      if (!id) return
      try {
        const [a, d] = await Promise.all([get_loan_application(id), list_application_documents(id)])
        setApp(a)
        setDocs(d.items)
        try {
          const r = await list_risk_assessments({ application_id: id })
          if (r.items.length > 0) setRisk(r.items[0])
        } catch { }
      } catch (e) {
        setToast({ msg: (e as Error).message, type: 'error' })
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [id])
  const handleUploadDoc = async () => {
    if (!id) return
    setSaving(true)
    try {
      await upload_application_document(id, docForm)
      const d = await list_application_documents(id)
      setDocs(d.items)
      setShowDocModal(false)
      setToast({ msg: 'Document uploaded', type: 'success' })
    } catch (e) {
      setToast({ msg: (e as Error).message, type: 'error' })
    } finally {
      setSaving(false)
    }
  }
  const handleDeleteDoc = async (docId: string) => {
    if (!id || !window.confirm('Delete this document?')) return
    try {
      await delete_application_document(id, docId)
      setDocs(d => d.filter(x => x.id !== docId))
      setToast({ msg: 'Document deleted', type: 'success' })
    } catch (e) {
      setToast({ msg: (e as Error).message, type: 'error' })
    }
  }
  const handleRunRisk = async () => {
    if (!id) return
    setSaving(true)
    try {
      const r = await create_risk_assessment({ application_id: id })
      setRisk(r)
      setToast({ msg: 'Risk assessment initiated', type: 'success' })
    } catch (e) {
      setToast({ msg: (e as Error).message, type: 'error' })
    } finally {
      setSaving(false)
    }
  }
  const formatCurrency = (n: number) => '₹' + n.toLocaleString('en-IN')
  const formatDate = (d: string) => new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
  const toggle = (key: string) => setOpenSections(s => ({ ...s, [key]: !s[key] }))
  const getStatusColor = (s: string) => {
    switch (s) {
      case 'draft': return 'gray'; case 'submitted': case 'under_review': return 'yellow'; case 'approved': return 'green'; case 'rejected': return 'red'; case 'disbursed': return 'purple'; default: return 'gray'
    }
  }
  if (loading) return <div className="loading"><div className="spinner"></div></div>
  if (!app) return <div className="empty-state"><p className="empty-state-text">Application not found</p></div>
  return (
    <div>
      <a className="back-link" onClick={() => navigate('/applications')}>← Back to Applications</a>
      <div className="page-header">
        <div>
          <h1 className="page-title">{app.application_number}</h1>
          <p style={{ color: 'var(--text-muted)', marginTop: '0.25rem' }}>{app.customer_name}</p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          {!risk && app.status !== 'draft' && <button className="btn btn-primary" onClick={handleRunRisk} disabled={saving}>{saving ? 'Running...' : 'Run Risk Assessment'}</button>}
          {risk && <button className="btn btn-secondary" onClick={() => navigate(`/risk-assessments/${risk.id}`)}>View Risk Report</button>}
        </div>
      </div>
      <div className="detail-grid">
        <div className="detail-section">
          <div className="section-header" onClick={() => toggle('details')}>
            <span className="section-title">Application Details</span>
            <span className={`section-toggle ${openSections.details ? 'open' : ''}`}>▼</span>
          </div>
          {openSections.details && (
            <div className="section-body">
              <div className="detail-row"><span className="detail-label">Status</span><span className="detail-value"><span className={`pill pill-${getStatusColor(app.status)}`}>{app.status.replace('_', ' ')}</span></span></div>
              <div className="detail-row"><span className="detail-label">Requested Amount</span><span className="detail-value currency">{formatCurrency(app.requested_amount)}</span></div>
              {app.approved_amount && <div className="detail-row"><span className="detail-label">Approved Amount</span><span className="detail-value currency" style={{ color: 'var(--accent-green)' }}>{formatCurrency(app.approved_amount)}</span></div>}
              <div className="detail-row"><span className="detail-label">Tenure</span><span className="detail-value">{app.tenure_months} months</span></div>
              {app.interest_rate && <div className="detail-row"><span className="detail-label">Interest Rate</span><span className="detail-value">{app.interest_rate}% p.a.</span></div>}
              <div className="detail-row"><span className="detail-label">Purpose</span><span className="detail-value">{app.purpose.replace('_', ' ')}</span></div>
              <div className="detail-row"><span className="detail-label">Channel</span><span className="detail-value">{app.channel}</span></div>
              <div className="detail-row"><span className="detail-label">Created</span><span className="detail-value">{formatDate(app.created_at)}</span></div>
              {app.submitted_at && <div className="detail-row"><span className="detail-label">Submitted</span><span className="detail-value">{formatDate(app.submitted_at)}</span></div>}
              {app.rejection_reason && <div className="detail-row"><span className="detail-label">Rejection Reason</span><span className="detail-value" style={{ color: 'var(--accent-red)' }}>{app.rejection_reason}</span></div>}
            </div>
          )}
        </div>
        <div className="detail-section">
          <div className="section-header" onClick={() => toggle('documents')}>
            <span className="section-title">Documents ({docs.length})</span>
            <span className={`section-toggle ${openSections.documents ? 'open' : ''}`}>▼</span>
          </div>
          {openSections.documents && (
            <div className="section-body">
              <button className="btn btn-sm btn-secondary" style={{ marginBottom: '1rem' }} onClick={() => setShowDocModal(true)}>+ Upload Document</button>
              {docs.length === 0 ? <p style={{ color: 'var(--text-muted)' }}>No documents uploaded</p> : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  {docs.map(d => (
                    <div key={d.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.75rem', background: 'var(--bg-tertiary)', borderRadius: 'var(--radius-sm)' }}>
                      <div>
                        <div style={{ fontWeight: 500 }}>{d.document_type.replace('_', ' ')}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{d.file_name}</div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <span className={`pill pill-${d.verification_status === 'verified' ? 'green' : d.verification_status === 'rejected' ? 'red' : 'yellow'}`}>{d.verification_status}</span>
                        <button className="icon-btn danger" onClick={() => handleDeleteDoc(d.id)}>🗑️</button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
      {risk && (
        <div className="detail-section" style={{ marginTop: '1.5rem' }}>
          <div className="section-header" onClick={() => toggle('risk')}>
            <span className="section-title">Risk Assessment Summary</span>
            <span className={`section-toggle ${openSections.risk ? 'open' : ''}`}>▼</span>
          </div>
          {openSections.risk && (
            <div className="section-body">
              <div className="detail-row"><span className="detail-label">Risk Grade</span><span className="detail-value"><span className={`pill pill-${risk.risk_grade === 'A' || risk.risk_grade === 'B' ? 'green' : risk.risk_grade === 'C' ? 'yellow' : 'red'}`}>{risk.risk_grade}</span></span></div>
              <div className="detail-row"><span className="detail-label">Credit Score</span><span className="detail-value">{risk.credit_score || '-'}</span></div>
              <div className="detail-row"><span className="detail-label">Risk Score</span><span className="detail-value">{risk.risk_score || '-'}</span></div>
              <div className="detail-row"><span className="detail-label">Recommendation</span><span className="detail-value"><span className={`pill pill-${risk.recommendation === 'approve' ? 'green' : risk.recommendation === 'reject' ? 'red' : 'yellow'}`}>{risk.recommendation}</span></span></div>
              {risk.fraud_flag && <div className="detail-row"><span className="detail-label">Fraud Alert</span><span className="detail-value fraud-indicator">⚠️ Potential fraud detected</span></div>}
            </div>
          )}
        </div>
      )}
      {showDocModal && (
        <div className="modal-overlay" onClick={() => setShowDocModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Upload Document</h3>
              <button className="modal-close" onClick={() => setShowDocModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Document Type</label>
                <select className="form-input" value={docForm.document_type} onChange={e => setDocForm(f => ({ ...f, document_type: e.target.value as DocumentCreate['document_type'] }))}>
                  {DOCUMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">File Name</label>
                <input className="form-input" value={docForm.file_name} onChange={e => setDocForm(f => ({ ...f, file_name: e.target.value, file_url: `/uploads/${e.target.value}` }))} placeholder="document.pdf" />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowDocModal(false)}>Cancel</button>
              <button className="btn btn-primary" disabled={saving || !docForm.file_name} onClick={handleUploadDoc}>{saving ? 'Uploading...' : 'Upload'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`} onClick={() => setToast(null)}>{toast.msg}</div>}
    </div>
  )
}