import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { list_risk_assessments } from '../api-client'
import type { RiskAssessmentResponse, RiskAssessmentListParams } from '../types'
import { RISK_GRADE_OPTIONS, RECOMMENDATION_OPTIONS } from '../types'
import DataTable from '../components/DataTable'
import type { Column } from '../components/DataTable'
export default function RiskAssessmentsPage() {
  const navigate = useNavigate()
  const [items, setItems] = useState<RiskAssessmentResponse[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState<RiskAssessmentListParams>({ page: 1, page_size: 20 })
  const [toast, setToast] = useState<string | null>(null)
  const loadData = async (p: RiskAssessmentListParams) => {
    setLoading(true)
    try {
      const res = await list_risk_assessments(p)
      setItems(res.items)
      setTotal(res.total)
    } catch (e) {
      setToast((e as Error).message)
    } finally {
      setLoading(false)
    }
  }
  useEffect(() => { loadData(filters) }, [filters])
  const formatDate = (d: string | null) => d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '-'
  const getGradeColor = (g: string | null) => {
    if (!g) return 'gray'
    if (g === 'A' || g === 'B') return 'green'
    if (g === 'C') return 'yellow'
    if (g === 'D') return 'orange'
    return 'red'
  }
  const columns: Column<RiskAssessmentResponse>[] = [
    { key: 'application_number', header: 'Application #' },
    { key: 'credit_score', header: 'Credit Score', render: v => v ?? '-' },
    { key: 'risk_score', header: 'Risk Score', render: v => v ?? '-' },
    { key: 'risk_grade', header: 'Grade', render: v => v ? <span className={`pill pill-${getGradeColor(String(v))}`}>{String(v)}</span> : '-' },
    { key: 'fraud_flag', header: 'Fraud', render: v => v ? <span className="fraud-indicator">⚠️ Yes</span> : 'No' },
    { key: 'recommendation', header: 'Recommendation', render: v => v ? <span className={`pill pill-${v === 'approve' ? 'green' : v === 'reject' ? 'red' : 'yellow'}`}>{String(v)}</span> : '-' },
    { key: 'assessed_at', header: 'Assessed', render: v => formatDate(v as string | null) },
  ]
  const totalPages = Math.ceil(total / 20)
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Risk Assessments</h1>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Risk Grade</label>
          <select className="input" value={filters.risk_grade ?? ''} onChange={e => setFilters(f => ({ ...f, risk_grade: e.target.value as RiskAssessmentListParams['risk_grade'] || undefined, page: 1 }))}>
            <option value="">All</option>
            {RISK_GRADE_OPTIONS.map(g => <option key={g} value={g}>{g}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Recommendation</label>
          <select className="input" value={filters.recommendation ?? ''} onChange={e => setFilters(f => ({ ...f, recommendation: e.target.value as RiskAssessmentListParams['recommendation'] || undefined, page: 1 }))}>
            <option value="">All</option>
            {RECOMMENDATION_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Fraud Flag</label>
          <input type="checkbox" checked={filters.fraud_flag === true} onChange={e => setFilters(f => ({ ...f, fraud_flag: e.target.checked ? true : undefined, page: 1 }))} />
        </div>
      </div>
      <div className="table-container">
        <DataTable data={items} columns={columns} loading={loading} onRowClick={row => navigate(`/risk-assessments/${row.id}`)} />
        <div className="pagination">
          <span className="pagination-info">Showing {items.length} of {total}</span>
          <div className="pagination-controls">
            <button className="pagination-btn" disabled={page <= 1} onClick={() => { setPage(p => p - 1); setFilters(f => ({ ...f, page: page - 1 })) }}>Prev</button>
            <span style={{ padding: '0.5rem', color: 'var(--text-muted)' }}>Page {page} of {totalPages || 1}</span>
            <button className="pagination-btn" disabled={page >= totalPages} onClick={() => { setPage(p => p + 1); setFilters(f => ({ ...f, page: page + 1 })) }}>Next</button>
          </div>
        </div>
      </div>
      {toast && <div className="toast error" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  )
}