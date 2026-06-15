import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_insight, update_insight_status } from '../api-client'
import type { InsightDetailResponse } from '../types'
import { INSIGHT_STATUS_OPTIONS } from '../types'
export default function InsightDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [insight, setInsight] = useState<InsightDetailResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  useEffect(() => {
    if (!id) return
    const load = async () => {
      setLoading(true)
      try {
        const data = await get_insight(id)
        setInsight(data)
      } catch (e) { setError((e as Error).message) }
      finally { setLoading(false) }
    }
    load()
  }, [id])
  const handleStatusChange = async (status: string) => {
    if (!id) return
    try {
      const updated = await update_insight_status(id, { status: status as 'new' | 'acknowledged' | 'resolved' | 'dismissed' })
      setInsight(prev => prev ? { ...prev, ...updated } : null)
      setToast('Status updated')
    } catch (e) { setToast((e as Error).message) }
  }
  if (loading) return <div className="loading">Loading...</div>
  if (error) return <div className="error-message">{error}</div>
  if (!insight) return <div className="empty-state">Insight not found</div>
  return (
    <div className="page">
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
      <div className="page-header">
        <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
        <h1>{insight.title}</h1>
      </div>
      <div className="detail-grid">
        <div className="detail-card">
          <h3>Details</h3>
          <p><strong>ID:</strong> {insight.id}</p>
          <p><strong>Type:</strong> {insight.insight_type}</p>
          <p><strong>Severity:</strong> <span className={`severity-badge severity-${insight.severity}`}>{insight.severity}</span></p>
          <p><strong>Status:</strong>
            <select value={insight.status} onChange={e => handleStatusChange(e.target.value)}>
              {INSIGHT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </p>
          <p><strong>Analysis:</strong> {insight.analysis_id || '-'}</p>
          <p><strong>Created:</strong> {new Date(insight.created_at).toLocaleString()}</p>
        </div>
        <div className="detail-card">
          <h3>Description</h3>
          <p>{insight.description}</p>
        </div>
        {insight.recommendations && insight.recommendations.length > 0 && (
          <div className="detail-card">
            <h3>Recommendations</h3>
            <ul>{insight.recommendations.map((r, i) => <li key={i}>{r}</li>)}</ul>
          </div>
        )}
        {insight.related_insights && insight.related_insights.length > 0 && (
          <div className="detail-card">
            <h3>Related Insights</h3>
            <ul>{insight.related_insights.map((ri, i) => <li key={i}><a href={`/insights/${ri}`}>{ri}</a></li>)}</ul>
          </div>
        )}
      </div>
    </div>
  )
}