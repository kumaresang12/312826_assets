import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_risk_assessment, run_credit_check, run_fraud_check } from '../api-client'
import type { RiskAssessmentResponse } from '../types'
export default function CreditCheckPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [risk, setRisk] = useState<RiskAssessmentResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [running, setRunning] = useState<string | null>(null)
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null)
  useEffect(() => {
    const load = async () => {
      if (!id) return
      try {
        const r = await get_risk_assessment(id)
        setRisk(r)
      } catch (e) {
        setToast({ msg: (e as Error).message, type: 'error' })
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [id])
  const handleCreditCheck = async () => {
    if (!id) return
    setRunning('credit')
    try {
      const r = await run_credit_check(id)
      setRisk(r)
      setToast({ msg: 'Credit check completed', type: 'success' })
    } catch (e) {
      setToast({ msg: (e as Error).message, type: 'error' })
    } finally {
      setRunning(null)
    }
  }
  const handleFraudCheck = async () => {
    if (!id) return
    setRunning('fraud')
    try {
      const r = await run_fraud_check(id)
      setRisk(r)
      setToast({ msg: 'Fraud check completed', type: 'success' })
    } catch (e) {
      setToast({ msg: (e as Error).message, type: 'error' })
    } finally {
      setRunning(null)
    }
  }
  const formatCurrency = (n: number | null) => n ? '₹' + n.toLocaleString('en-IN') : '-'
  const formatDate = (d: string | null) => d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '-'
  const getGradeColor = (g: string | null) => {
    if (!g) return 'gray'
    if (g === 'A' || g === 'B') return 'green'
    if (g === 'C') return 'yellow'
    return 'red'
  }
  if (loading) return <div className="loading"><div className="spinner"></div></div>
  if (!risk) return <div className="empty-state"><p className="empty-state-text">Risk assessment not found</p></div>
  return (
    <div>
      <a className="back-link" onClick={() => navigate('/risk-assessments')}>← Back to Risk Assessments</a>
      <div className="page-header">
        <div>
          <h1 className="page-title">Risk Assessment</h1>
          <p style={{ color: 'var(--text-muted)', marginTop: '0.25rem' }}>{risk.application_number}</p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-secondary" onClick={handleCreditCheck} disabled={running !== null}>{running === 'credit' ? 'Running...' : 'Run Credit Check'}</button>
          <button className="btn btn-secondary" onClick={handleFraudCheck} disabled={running !== null}>{running === 'fraud' ? 'Running...' : 'Run Fraud Check'}</button>
          <button className="btn btn-primary" onClick={() => navigate(`/applications/${risk.application_id}`)}>View Application</button>
        </div>
      </div>
      <div className="detail-grid">
        <div className="card">
          <div className="card-header"><h3 className="card-title">Credit Analysis</h3></div>
          <div style={{ padding: '1.5rem' }}>
            <div className="detail-row"><span className="detail-label">Credit Score</span><span className="detail-value" style={{ fontSize: '1.5rem', fontWeight: 700 }}>{risk.credit_score || '-'}</span></div>
            <div className="detail-row"><span className="detail-label">Score Source</span><span className="detail-value">{risk.credit_score_source || '-'}</span></div>
            <div className="detail-row"><span className="detail-label">Risk Score</span><span className="detail-value">{risk.risk_score || '-'}</span></div>
            <div className="detail-row"><span className="detail-label">Risk Grade</span><span className="detail-value"><span className={`pill pill-${getGradeColor(risk.risk_grade)}`} style={{ fontSize: '1rem', padding: '0.375rem 0.875rem' }}>{risk.risk_grade || '-'}</span></span></div>
            <div className="detail-row"><span className="detail-label">DTI Ratio</span><span className="detail-value">{risk.debt_to_income_ratio ? `${risk.debt_to_income_ratio}%` : '-'}</span></div>
            <div className="detail-row"><span className="detail-label">Existing Obligations</span><span className="detail-value currency">{formatCurrency(risk.existing_obligations)}</span></div>
          </div>
        </div>
        <div className="card">
          <div className="card-header"><h3 className="card-title">Verification Status</h3></div>
          <div style={{ padding: '1.5rem' }}>
            <div className="detail-row"><span className="detail-label">Income Verified</span><span className="detail-value">{risk.income_verified ? '✅ Yes' : '❌ No'}</span></div>
            <div className="detail-row"><span className="detail-label">Employment Verified</span><span className="detail-value">{risk.employment_verified ? '✅ Yes' : '❌ No'}</span></div>
            <div className="detail-row"><span className="detail-label">Duplicate Application</span><span className="detail-value">{risk.duplicate_application_flag ? '⚠️ Yes' : 'No'}</span></div>
            <div className="detail-row"><span className="detail-label">Assessed At</span><span className="detail-value">{formatDate(risk.assessed_at)}</span></div>
          </div>
        </div>
      </div>
      <div className="detail-grid" style={{ marginTop: '1.5rem' }}>
        <div className="card">
          <div className="card-header"><h3 className="card-title">Fraud Analysis</h3>{risk.fraud_flag && <span className="pill pill-red">⚠️ Alert</span>}</div>
          <div style={{ padding: '1.5rem' }}>
            <div className="detail-row"><span className="detail-label">Fraud Flag</span><span className="detail-value" style={{ color: risk.fraud_flag ? 'var(--accent-red)' : 'var(--accent-green)' }}>{risk.fraud_flag ? 'Detected' : 'Clear'}</span></div>
            {risk.fraud_indicators.length > 0 && (
              <div style={{ marginTop: '1rem' }}>
                <span className="detail-label">Fraud Indicators:</span>
                <ul style={{ marginTop: '0.5rem', paddingLeft: '1.25rem', color: 'var(--accent-red)' }}>
                  {risk.fraud_indicators.map((f, i) => <li key={i}>{f}</li>)}
                </ul>
              </div>
            )}
          </div>
        </div>
        <div className="card">
          <div className="card-header"><h3 className="card-title">Recommendation</h3></div>
          <div style={{ padding: '1.5rem' }}>
            <div style={{ textAlign: 'center', padding: '1rem' }}>
              <span className={`pill pill-${risk.recommendation === 'approve' ? 'green' : risk.recommendation === 'reject' ? 'red' : 'yellow'}`} style={{ fontSize: '1.25rem', padding: '0.5rem 1.5rem' }}>{risk.recommendation?.toUpperCase() || 'PENDING'}</span>
            </div>
            {risk.recommended_amount && <div className="detail-row"><span className="detail-label">Recommended Amount</span><span className="detail-value currency">{formatCurrency(risk.recommended_amount)}</span></div>}
            {risk.recommended_rate && <div className="detail-row"><span className="detail-label">Recommended Rate</span><span className="detail-value">{risk.recommended_rate}% p.a.</span></div>}
            {risk.risk_factors.length > 0 && (
              <div style={{ marginTop: '1rem' }}>
                <span className="detail-label">Risk Factors:</span>
                <ul style={{ marginTop: '0.5rem', paddingLeft: '1.25rem', color: 'var(--text-secondary)' }}>
                  {risk.risk_factors.map((f, i) => <li key={i}>{f}</li>)}
                </ul>
              </div>
            )}
          </div>
        </div>
      </div>
      {toast && <div className={`toast ${toast.type}`} onClick={() => setToast(null)}>{toast.msg}</div>}
    </div>
  )
}