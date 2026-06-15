import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { list_insights, update_insight_status } from '../api-client'
import type { InsightResponse, InsightListParams, InsightType, InsightSeverity, InsightStatus } from '../types'
import { INSIGHT_TYPE_OPTIONS, INSIGHT_SEVERITY_OPTIONS, INSIGHT_STATUS_OPTIONS } from '../types'
import DataTable, { Column } from '../components/DataTable'
export default function InsightsPage() {
  const navigate = useNavigate()
  const [insights, setInsights] = useState<InsightResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filters, setFilters] = useState<InsightListParams>({})
  const [toast, setToast] = useState<string | null>(null)
  const loadData = async (params: InsightListParams) => {
    setLoading(true)
    try {
      const res = await list_insights(params)
      setInsights(res.items)
    } catch (e) { setError((e as Error).message) }
    finally { setLoading(false) }
  }
  useEffect(() => { loadData(filters) }, [filters])
  const handleStatusChange = async (id: string, status: string) => {
    try {
      await update_insight_status(id, { status: status as 'new' | 'acknowledged' | 'resolved' | 'dismissed' })
      loadData(filters)
      setToast('Status updated')
    } catch (e) { setToast((e as Error).message) }
  }
  const columns: Column<InsightResponse>[] = [
    { key: 'title', header: 'Title' },
    { key: 'insight_type', header: 'Type' },
    { key: 'severity', header: 'Severity', render: (v) => <span className={`severity-badge severity-${v}`}>{String(v)}</span> },
    { key: 'status', header: 'Status', render: (v, row) => (
      <select value={String(v)} onChange={e => handleStatusChange(row.id, e.target.value)}>
        {INSIGHT_STATUS_OPTIONS.map((s: InsightStatus) => <option key={s} value={s}>{s}</option>)}
      </select>
    )},
    { key: 'created_at', header: 'Created', render: (v) => new Date(String(v)).toLocaleString() },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <button className="btn btn-sm" onClick={() => navigate(`/insights/${row.id}`)}>View</button>
    )}
  ]
  return (
    <div className="page">
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
      <div className="page-header"><h1>Insights</h1></div>
      <div className="filter-bar">
        <input placeholder="Search..." value={filters.search || ''} onChange={e => setFilters({ ...filters, search: e.target.value })} />
        <select value={filters.insight_type || ''} onChange={e => setFilters({ ...filters, insight_type: (e.target.value || undefined) as InsightType | undefined })}>
          <option value="">All Types</option>
          {INSIGHT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
        <select value={filters.severity || ''} onChange={e => setFilters({ ...filters, severity: (e.target.value || undefined) as InsightSeverity | undefined })}>
          <option value="">All Severities</option>
          {INSIGHT_SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select value={filters.status || ''} onChange={e => setFilters({ ...filters, status: (e.target.value || undefined) as InsightStatus | undefined })}>
          <option value="">All Statuses</option>
          {INSIGHT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      {loading ? <div className="loading">Loading...</div> : error ? <div className="error-message">{error}</div> : insights.length === 0 ? <div className="empty-state">No insights found.</div> : <DataTable data={insights} columns={columns} />}
    </div>
  )
}