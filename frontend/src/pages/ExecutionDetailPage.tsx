import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_execution, cancel_execution, get_execution_logs } from '../api-client'
import type { ExecutionDetailResponse, ExecutionLogsResponse } from '../types'
export default function ExecutionDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [execution, setExecution] = useState<ExecutionDetailResponse | null>(null)
  const [logs, setLogs] = useState<ExecutionLogsResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [cancelling, setCancelling] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  useEffect(() => {
    if (!id) return
    const load = async () => {
      setLoading(true)
      try {
        const data = await get_execution(id)
        setExecution(data)
        const l = await get_execution_logs(id)
        setLogs(l)
      } catch (e) { setError((e as Error).message) }
      finally { setLoading(false) }
    }
    load()
  }, [id])
  const handleCancel = async () => {
    if (!id || !window.confirm('Cancel this execution?')) return
    setCancelling(true)
    try {
      const updated = await cancel_execution(id)
      setExecution(prev => prev ? { ...prev, ...updated } : null)
      setToast('Execution cancelled')
    } catch (e) { setToast((e as Error).message) }
    finally { setCancelling(false) }
  }
  if (loading) return <div className="loading">Loading...</div>
  if (error) return <div className="error-message">{error}</div>
  if (!execution) return <div className="empty-state">Execution not found</div>
  const canCancel = execution.status === 'pending' || execution.status === 'running'
  return (
    <div className="page">
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
      <div className="page-header">
        <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
        <h1>Execution {execution.id.slice(0, 8)}</h1>
        {canCancel && (
          <button className="btn btn-danger" onClick={handleCancel} disabled={cancelling}>{cancelling ? 'Cancelling...' : 'Cancel'}</button>
        )}
      </div>
      <div className="detail-grid">
        <div className="detail-card">
          <h3>Details</h3>
          <p><strong>ID:</strong> {execution.id}</p>
          <p><strong>Pipeline:</strong> {execution.pipeline_id}</p>
          <p><strong>Status:</strong> <span className={`status-badge status-${execution.status}`}>{execution.status}</span></p>
          <p><strong>Priority:</strong> {execution.priority}</p>
          <p><strong>Started:</strong> {execution.started_at ? new Date(execution.started_at).toLocaleString() : '-'}</p>
          <p><strong>Completed:</strong> {execution.completed_at ? new Date(execution.completed_at).toLocaleString() : '-'}</p>
          {execution.error_message && <p><strong>Error:</strong> <span className="error-text">{execution.error_message}</span></p>}
        </div>
        {execution.step_results && execution.step_results.length > 0 && (
          <div className="detail-card">
            <h3>Step Results</h3>
            <table className="data-table">
              <thead><tr><th>Step</th><th>Agent</th><th>Status</th><th>Duration</th></tr></thead>
              <tbody>
                {execution.step_results.map((sr, i) => (
                  <tr key={i}>
                    <td>{sr.step_name}</td>
                    <td>{sr.agent_id}</td>
                    <td><span className={`status-badge status-${sr.status}`}>{sr.status}</span></td>
                    <td>{sr.duration_ms ?? '-'}ms</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {logs && logs.entries && logs.entries.length > 0 && (
          <div className="detail-card">
            <h3>Logs ({logs.total})</h3>
            <div className="logs-container">
              {logs.entries.map((log, i) => (
                <div key={i} className={`log-entry log-${log.level}`}>
                  <span className="log-time">{new Date(log.timestamp).toLocaleTimeString()}</span>
                  <span className="log-level">{log.level}</span>
                  <span className="log-message">{log.message}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}