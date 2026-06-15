import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_insight, update_insight_status } from '../api-client'
import type { InsightDetailResponse, InsightStatus } from '../types'
import { INSIGHT_STATUS_OPTIONS } from '../types'
export default function InsightDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [insight, setInsight] = useState<InsightDetailResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  useEffect(() => {
    if (!id) return
    setLoading(true)
    get_insight(id).then(i => { setInsight(i) }).catch(e => setToast((e as Error).message)).finally(() => setLoading(false))
  }, [id])
  const handleStatusChange = async (status: InsightStatus) => {
    if (!id) return
    setSaving(true)
    try { await update_insight_status(id, { status }); setToast('Status updated'); const i = await get_insight(id); setInsight(i) }
    catch (e) { setToast((e as Error).message) }
    finally { setSaving(false) }
  }
  if (loading) return <div className="page-content"><div className="loading-skeleton skeleton-card" /></div>
  if (!insight) return <div className="page-content"><p>Insight not found</p></div>
  const severityColors: Record<string, string> = { low: 'gray', medium: 'yellow', high: 'orange', critical: 'red' }
  const statusColors: Record<string, string> = { new: 'blue', acknowledged: 'yellow', resolved: 'green', dismissed: 'gray' }
  return (
    <>
      <header className="page-header">
        <div className="breadcrumb"><a onClick={() => navigate('/insights')}>Insights</a><span>/</span><span>{insight.title.slice(0, 30)}...</span></div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start' }}>
          <div><h1 className="page-title">{insight.title}</h1><p className="page-subtitle">Analysis: {insight.analysis_id}</p></div>
          <div className="page-actions">
            <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          </div>
        </div>
      </header>
      <div className="page-content">
        <div className="detail-grid">
          <div className="detail-section">
            <div className="detail-section-header">💡 Insight Details</div>
            <div className="detail-section-body">
              <div className="detail-row"><span className="detail-label">Type</span><span className="detail-value" style={{ textTransform: 'capitalize' }}>{insight.insight_type}</span></div>
              <div className="detail-row"><span className="detail-label">Severity</span><span className={`pill ${severityColors[insight.severity]}`}>{insight.severity}</span></div>
              <div className="detail-row"><span className="detail-label">Status</span><select className="inline-select" value={insight.status} onChange={e => handleStatusChange(e.target.value as InsightStatus)} disabled={saving}>{INSIGHT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
              <div className="detail-row"><span className="detail-label">Created</span><span className="detail-value">{new Date(insight.created_at).toLocaleString()}</span></div>
            </div>
          </div>
          <div className="detail-section">
            <div className="detail-section-header">📄 Description</div>
            <div className="detail-section-body"><p style={{ color: 'var(--text-secondary)', lineHeight: '1.7' }}>{insight.description}</p></div>
          </div>
        </div>
        {insight.recommendations && insight.recommendations.length > 0 && (
          <div className="card" style={{ marginTop: '24px' }}>
            <div className="card-header"><span className="card-title">Recommendations</span></div>
            <div className="card-body"><ul style={{ paddingLeft: '20px', color: 'var(--text-secondary)' }}>{insight.recommendations.map((r, i) => <li key={i} style={{ marginBottom: '8px' }}>{r}</li>)}</ul></div>
          </div>
        )}
        {insight.related_insights && insight.related_insights.length > 0 && (
          <div className="card" style={{ marginTop: '24px' }}>
            <div className="card-header"><span className="card-title">Related Insights</span></div>
            <div className="card-body" style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>{insight.related_insights.map((rid, i) => <button key={i} className="btn btn-secondary btn-sm" onClick={() => navigate(`/insights/${rid}`)}>{rid.slice(0, 8)}...</button>)}</div>
          </div>
        )}
      </div>
      {toast && <div className="toast info" onClick={() => setToast(null)}>{toast}</div>}
    </>
  )
}