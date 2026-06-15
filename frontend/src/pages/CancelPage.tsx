import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_execution, cancel_execution, get_execution_logs } from '../api-client';
import type { ExecutionDetailResponse, ExecutionLogEntry, ExecutionLogsParams } from '../types';
import { LOG_LEVEL_OPTIONS } from '../types';
export default function CancelPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [execution, setExecution] = useState<ExecutionDetailResponse | null>(null);
  const [logs, setLogs] = useState<ExecutionLogEntry[]>([]);
  const [logParams, setLogParams] = useState<ExecutionLogsParams>({ page: 1, page_size: 100 });
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState(false);
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      setLoading(true);
      try {
        const [e, l] = await Promise.all([get_execution(id), get_execution_logs(id, logParams)]);
        setExecution(e);
        setLogs(l.items);
      } catch (e) { setToast((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, [id, logParams]);
  const handleCancel = async () => {
    if (!id) return;
    setCancelling(true);
    try {
      await cancel_execution(id);
      setToast('Execution cancelled');
      const e = await get_execution(id);
      setExecution(e);
    } catch (e) { setToast((e as Error).message); }
    finally { setCancelling(false); }
  };
  if (loading) return <div className="page-content"><div className="skeleton skeleton-title" /><div className="detail-grid">{[1, 2, 3].map(i => <div key={i} className="skeleton" style={{ height: 200 }} />)}</div></div>;
  if (!execution) return <div className="page-content"><div className="card"><div className="card-body">Execution not found</div></div></div>;
  const canCancel = execution.status === 'running' || execution.status === 'pending';
  return (
    <>
      <a className="back-link" onClick={() => navigate('/executions')}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>Back to Executions</a>
      <div className="page-header">
        <div><h1 className="page-title">Execution: {execution.pipeline_name}</h1><p className="page-subtitle">Started {execution.started_at ? new Date(execution.started_at).toLocaleString() : 'Pending'}</p></div>
        <div className="header-actions">{canCancel && <button className="btn btn-danger" onClick={handleCancel} disabled={cancelling}>{cancelling ? 'Cancelling...' : 'Cancel Execution'}</button>}</div>
      </div>
      <div className="detail-grid">
        <div className="detail-section">
          <div className="detail-section-header">Execution Details</div>
          <div className="detail-section-body">
            <div className="detail-row"><span className="detail-label">ID</span><span className="detail-value" style={{ fontFamily: 'monospace', fontSize: 12 }}>{execution.id}</span></div>
            <div className="detail-row"><span className="detail-label">Pipeline</span><span className="detail-value" style={{ cursor: 'pointer', color: 'var(--accent-blue)' }} onClick={() => navigate(`/pipelines/${execution.pipeline_id}`)}>{execution.pipeline_name}</span></div>
            <div className="detail-row"><span className="detail-label">Status</span><span className="detail-value"><span className={`pill pill-${execution.status}`}>{execution.status}</span></span></div>
            <div className="detail-row"><span className="detail-label">Priority</span><span className="detail-value"><span className="tag">{execution.priority}</span></span></div>
            <div className="detail-row"><span className="detail-label">Progress</span><span className="detail-value"><div className="progress-bar" style={{ width: 100 }}><div className={`progress-fill ${execution.status === 'failed' ? 'red' : execution.status === 'completed' ? 'green' : ''}`} style={{ width: `${execution.progress_percent}%` }} /></div></span></div>
            <div className="detail-row"><span className="detail-label">Current Stage</span><span className="detail-value">{execution.current_stage || '-'}</span></div>
            <div className="detail-row"><span className="detail-label">Duration</span><span className="detail-value">{execution.duration_ms ? `${(execution.duration_ms / 1000).toFixed(2)}s` : '-'}</span></div>
            <div className="detail-row"><span className="detail-label">Retry Count</span><span className="detail-value">{execution.retry_count}</span></div>
            {execution.error_message && <div className="detail-row"><span className="detail-label">Error</span><span className="detail-value" style={{ color: 'var(--accent-red)' }}>{execution.error_message}</span></div>}
          </div>
        </div>
        <div className="detail-section">
          <div className="detail-section-header">Stage Results</div>
          <div className="detail-section-body">
            <div className="stages-timeline">
              {execution.stage_results.map((sr, i) => (
                <div key={sr.stage_id || i} className="stage-item">
                  <div className="stage-number" style={{ background: sr.status === 'completed' ? 'var(--accent-green)' : sr.status === 'failed' ? 'var(--accent-red)' : sr.status === 'running' ? 'var(--accent-blue)' : 'var(--bg-hover)' }}>{i + 1}</div>
                  <div className="stage-info"><div className="stage-name">{sr.stage_name}</div><div className="stage-type">{sr.duration_ms ? `${(sr.duration_ms / 1000).toFixed(2)}s` : '-'}</div></div>
                  <div className="stage-status"><span className={`pill pill-${sr.status}`}>{sr.status}</span></div>
                </div>
              ))}
              {execution.stage_results.length === 0 && <div className="empty-state"><p className="empty-text">No stage results yet</p></div>}
            </div>
          </div>
        </div>
        <div className="detail-section">
          <div className="detail-section-header">Parameters</div>
          <div className="detail-section-body"><div className="json-view">{JSON.stringify(execution.parameters, null, 2)}</div></div>
        </div>
      </div>
      <div className="card" style={{ marginTop: 24 }}>
        <div className="card-header">
          <h3 className="card-title">Logs</h3>
          <select className="filter-input" style={{ width: 'auto' }} value={logParams.level || ''} onChange={e => setLogParams(p => ({ ...p, level: e.target.value as ExecutionLogsParams['level'] || undefined }))}>
            <option value="">All Levels</option>
            {LOG_LEVEL_OPTIONS.map(l => <option key={l} value={l}>{l}</option>)}
          </select>
        </div>
        <div className="card-body" style={{ maxHeight: 400, overflow: 'auto', padding: 0 }}>
          {logs.map((log, i) => (
            <div key={i} className={`log-entry ${log.level}`}>
              <span className="log-timestamp">{new Date(log.timestamp).toLocaleTimeString()}</span>
              <span className="log-level">{log.level}</span>
              {log.stage && <span style={{ color: 'var(--text-muted)', marginRight: 12 }}>[{log.stage}]</span>}
              <span>{log.message}</span>
            </div>
          ))}
          {logs.length === 0 && <div className="empty-state"><p className="empty-text">No logs available</p></div>}
        </div>
      </div>
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </>
  );
}