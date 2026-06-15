import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_execution, get_execution_logs, cancel_execution } from '../api-client'
import type { ExecutionDetailResponse } from '../types'
const formatDuration = (ms: number | null | undefined) => { if (!ms) return '-'; if (ms < 1000) return `${ms}ms`; if (ms < 60000) return `${(ms / 1000).toFixed(1)}s`; return `${Math.floor(ms / 60000)}m ${Math.round((ms % 60000) / 1000)}s` }
export default function ExecutionDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [execution, setExecution] = useState<ExecutionDetailResponse | null>(null)
  const [logs, setLogs] = useState<Array<{ id: string; timestamp: string; level: string; message: string }>>([])
  const [logLevel, setLogLevel] = useState<string>('')
  const [showLogs, setShowLogs] = useState(false)
  const [loading, setLoading] = useState(true)
  const [cancelling, setCancelling] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  useEffect(() => {
    if (!id) return
    setLoading(true)
    get_execution(id).then(setExecution).catch(e => setToast((e as Error).message)).finally(() => setLoading(false))
  }, [id])
  const loadLogs = async () => {
    if (!id) return
    try { const res = await get_execution_logs(id, { level: logLevel || undefined, page_size: 100 }); setLogs(res.logs); setShowLogs(true) }
    catch (e) { setToast((e as Error).message) }
  }
  useEffect(() => { if (showLogs) loadLogs() }, [logLevel])
  const handleCancel = async () => {
    if (!id || !execution || !['pending', 'running'].includes(execution.status)) return
    setCancelling(true)
    try { await cancel_execution(id); setToast('Execution cancelled'); const e = await get_execution(id); setExecution(e) }
    catch (e) { setToast((e as Error).message) }
    finally { setCancelling(false) }
  }
  if (loading) return <div className="page-content"><div className="loading-skeleton skeleton-card" /></div>
  if (!execution) return <div className="page-content"><p>Execution not found</p></div>
  const statusColors: Record<string, string> = { pending: 'yellow', running: 'blue', completed: 'green', failed: 'red', cancelled: 'gray' }
  const priorityColors: Record<string, string> = { low: 'gray', normal: 'blue', high: 'orange', critical: 'red' }
  return (
    <>
      <header className="page-header">
        <div className="breadcrumb"><a onClick={() => navigate('/executions')}>Executions</a><span>/</span><span>{execution.id.slice(0, 8)}...</span></div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start' }}>
          <div><h1 className="page-title">Execution {execution.id.slice(0, 8)}</h1><p className="page-subtitle">Pipeline: {execution.pipeline_id}</p></div>
          <div className="page-actions">
            <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
            {['pending', 'running'].includes(execution.status) && <button className="btn btn-danger" onClick={handleCancel} disabled={cancelling}>{cancelling ? 'Cancelling...' : 'Cancel Execution'}</button>}
          </div>
        </div>
      </header>
      <div className="page-content">
        <div className="detail-grid">
          <div className="detail-section">
            <div className="detail-section-header">▶️ Execution Details</div>
            <div className="detail-section-body">
              <div className="detail-row"><span className="detail-label">Status</span><span className={`pill ${statusColors[execution.status]}`}>{execution.status}</span></div>
              <div className="detail-row"><span className="detail-label">Priority</span><span className={`pill ${priorityColors[execution.priority]}`}>{execution.priority}</span></div>
              <div className="detail-row"><span className="detail-label">Started</span><span className="detail-value">{execution.started_at ? new Date(execution.started_at).toLocaleString() : '-'}</span></div>
              <div className="detail-row"><span className="detail-label">Completed</span><span className="detail-value">{execution.completed_at ? new Date(execution.completed_at).toLocaleString() : '-'}</span></div>
              <div className="detail-row"><span className="detail-label">Duration</span><span className="detail-value">{formatDuration(execution.started_at && execution.completed_at ? new Date(execution.completed_at).getTime() - new Date(execution.started_at).getTime() : null)}</span></div>
              {execution.error_message && <div className="detail-row"><span className="detail-label">Error</span><span className="detail-value" style={{ color: 'var(--error)' }}>{execution.error_message}</span></div>}
            </div>
          </div>
          <div className="detail-section">
            <div className="detail-section-header">📋 Step Results ({execution.step_results?.length || 0})</div>
            <div className="detail-section-body">
              {execution.step_results?.map((step, i) => (
                <div key={i} style={{ padding: '12px', background: 'var(--bg-tertiary)', borderRadius: 'var(--radius-md)', marginBottom: '8px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                    <strong>{step.step_name}</strong>
                    <span className={`pill ${step.status === 'completed' ? 'green' : step.status === 'running' ? 'blue' : step.status === 'failed' ? 'red' : 'gray'}`}>{step.status}</span>
                  </div>
                  <div style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>Duration: {formatDuration(step.duration_ms)}</div>
                  {step.error && <div style={{ fontSize: '13px', color: 'var(--error)', marginTop: '4px' }}>{step.error}</div>}
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="card" style={{ marginTop: '24px' }}>
          <div className="card-header">
            <span className="card-title">Logs</span>
            <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
              {showLogs && <select className="input" style={{ minWidth: '120px' }} value={logLevel} onChange={e => setLogLevel(e.target.value)}><option value="">All Levels</option><option value="debug">debug</option><option value="info">info</option><option value="warning">warning</option><option value="error">error</option></select>}
              {!showLogs && <button className="btn btn-secondary btn-sm" onClick={loadLogs}>View Logs</button>}
            </div>
          </div>
          {showLogs && (
            <div className="card-body" style={{ padding: 0, maxHeight: '400px', overflowY: 'auto' }}>
              {logs.length === 0 ? <div style={{ padding: '20px', textAlign: 'center', color: 'var(--text-muted)' }}>No logs available</div> : logs.map((log: { id: string; timestamp: string; level: string; message: string }) => (
                <div key={log.id} className="log-entry">
                  <span className="log-timestamp">{new Date(log.timestamp).toLocaleTimeString()}</span>
                  <span className={`log-level ${log.level}`}>{log.level}</span>
                  <span>{log.message}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
      {toast && <div className="toast info" onClick={() => setToast(null)}>{toast}</div>}
    </>
  )
}