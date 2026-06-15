import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { list_executions, list_pipelines, cancel_execution } from '../api-client'
import DataTable, { Column } from '../components/DataTable'
import type { ExecutionResponse, ExecutionListParams, ExecutionStatus, PipelineResponse } from '../types'
import { EXECUTION_STATUS_OPTIONS } from '../types'
const statusColors: Record<ExecutionStatus, string> = { pending: 'yellow', running: 'blue', completed: 'green', failed: 'red', cancelled: 'gray' }
const formatDuration = (startedAt: string | null, completedAt: string | null) => { if (!startedAt || !completedAt) return '-'; const ms = new Date(completedAt).getTime() - new Date(startedAt).getTime(); if (ms < 1000) return `${ms}ms`; if (ms < 60000) return `${(ms / 1000).toFixed(1)}s`; return `${Math.floor(ms / 60000)}m ${Math.round((ms % 60000) / 1000)}s` }
export default function ExecutionsPage() {
  const navigate = useNavigate()
  const [executions, setExecutions] = useState<ExecutionResponse[]>([])
  const [pipelines, setPipelines] = useState<PipelineResponse[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState<ExecutionListParams>({})
  const [toast, setToast] = useState<string | null>(null)
  const [cancelling, setCancelling] = useState<string | null>(null)
  const loadData = async (p = page) => {
    setLoading(true)
    try { const [res, pRes] = await Promise.all([list_executions({ ...filters, page: p, page_size: 20 }), list_pipelines({ page_size: 100 })]); setExecutions(res.items); setTotal(res.total); setPipelines(pRes.items) }
    catch (e) { setToast((e as Error).message) }
    finally { setLoading(false) }
  }
  useEffect(() => { loadData(1); setPage(1) }, [filters])
  const handleCancel = async (item: ExecutionResponse, e: React.MouseEvent) => {
    e.stopPropagation()
    if (!['pending', 'running'].includes(item.status)) return
    setCancelling(item.id)
    try { await cancel_execution(item.id); setToast('Execution cancelled'); loadData() }
    catch (e) { setToast((e as Error).message) }
    finally { setCancelling(null) }
  }
  const columns: Column<ExecutionResponse>[] = [
    { key: 'pipeline_id', header: 'Pipeline', render: (v) => <strong>{String(v).slice(0, 8)}...</strong> },
    { key: 'status', header: 'Status', render: v => <span className={`pill ${statusColors[v as ExecutionStatus]}`}>{String(v)}</span> },
    { key: 'priority', header: 'Priority', render: v => <span className="pill blue">{String(v)}</span> },
    { key: 'started_at', header: 'Started', render: v => v ? new Date(String(v)).toLocaleString() : '-' },
    { key: 'completed_at', header: 'Duration', render: (v, r) => formatDuration(r.started_at, r.completed_at) },
    { key: 'error_message', header: 'Error', render: v => v ? <span style={{ color: 'var(--error)', maxWidth: '200px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', display: 'block' }} title={String(v)}>{String(v).slice(0, 50)}</span> : '-' },
    { key: 'id', header: '', render: (_, r) => ['pending', 'running'].includes(r.status) ? <button className="action-btn danger" onClick={e => handleCancel(r, e)} disabled={cancelling === r.id}>{cancelling === r.id ? '...' : '⛔'}</button> : null }
  ]
  return (
    <>
      <header className="page-header"><h1 className="page-title">Executions</h1><p className="page-subtitle">Monitor pipeline executions</p></header>
      <div className="page-content">
        <div className="filters-bar">
          <div className="filter-group"><label className="filter-label">Pipeline</label><select className="input" value={filters.pipeline_id || ''} onChange={e => setFilters(f => ({ ...f, pipeline_id: e.target.value || undefined }))}><option value="">All</option>{pipelines.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></div>
          <div className="filter-group"><label className="filter-label">Status</label><select className="input" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as ExecutionStatus || undefined }))}><option value="">All</option>{EXECUTION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
        </div>
        <div className="card"><DataTable data={executions} columns={columns} onRowClick={(r: ExecutionResponse) => navigate(`/executions/${r.id}`)} emptyMessage="No executions found" /></div>
      </div>
      {toast && <div className="toast info" onClick={() => setToast(null)}>{toast}</div>}
    </>
  )
}