import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_execution, cancel_execution, get_execution_logs } from '../api-client';
import { ExecutionResponse, LogEntryResponse, LOG_LEVEL_OPTIONS, LogLevel, LogListParams } from '../types';
export default function ExecutionDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [execution, setExecution] = useState<ExecutionResponse | null>(null);
  const [logs, setLogs] = useState<LogEntryResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'overview' | 'logs'>('overview');
  const [logFilters, setLogFilters] = useState<LogListParams>({ page: 1, page_size: 100 });
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [expandedSteps, setExpandedSteps] = useState<string[]>([]);
  useEffect(() => { if (id) { loadExecution(); loadLogs(); } }, [id]);
  useEffect(() => { if (id && activeTab === 'logs') loadLogs(); }, [logFilters, activeTab]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const loadExecution = async () => {
    setLoading(true);
    try { const data = await get_execution(id!); setExecution(data); }
    catch (e) { setToast({ message: (e as Error).message, type: 'error' }); }
    finally { setLoading(false); }
  };
  const loadLogs = async () => {
    try { const res = await get_execution_logs(id!, logFilters); setLogs(res.items); }
    catch (e) { setToast({ message: (e as Error).message, type: 'error' }); }
  };
  const handleCancel = async () => {
    if (!execution) return;
    setActionLoading(true);
    try { await cancel_execution(execution.id); setToast({ message: 'Execution cancelled', type: 'success' }); loadExecution(); }
    catch (e) { setToast({ message: (e as Error).message, type: 'error' }); }
    finally { setActionLoading(false); }
  };
  const toggleStep = (stepId: string) => {
    setExpandedSteps(prev => prev.includes(stepId) ? prev.filter(s => s !== stepId) : [...prev, stepId]);
  };
  if (loading) return <div className="card"><div className="skeleton skeleton-row" /><div className="skeleton skeleton-row" /></div>;
  if (!execution) return <div className="empty-state"><div className="empty-state-title">Execution not found</div></div>;
  const canCancel = execution.status === 'running' || execution.status === 'pending';
  return (
    <div>
      <button className="back-btn" onClick={() => navigate(-1)}>← Back to Executions</button>
      <div className="page-header">
        <div><h1 className="page-title">{execution.pipeline_name}</h1><p className="page-subtitle">Execution {execution.id.slice(0, 8)}...</p></div>
        <div style={{ display: 'flex', gap: '12px' }}>
          <button className="btn btn-ghost btn-icon" onClick={() => { loadExecution(); loadLogs(); }}>🔄</button>
          {canCancel && <button className="btn btn-danger" onClick={handleCancel} disabled={actionLoading}>{actionLoading ? 'Cancelling...' : '⏹️ Cancel'}</button>}
        </div>
      </div>
      <div className="tabs">
        <div className={`tab ${activeTab === 'overview' ? 'active' : ''}`} onClick={() => setActiveTab('overview')}>Overview</div>
        <div className={`tab ${activeTab === 'logs' ? 'active' : ''}`} onClick={() => setActiveTab('logs')}>Logs</div>
      </div>
      {activeTab === 'overview' && (
        <div className="detail-grid">
          <div className="card">
            <div className="detail-section">
              <h3 className="detail-section-title">Execution Details</h3>
              <div className="detail-row"><span className="detail-label">Status</span><span className="detail-value"><span className={`status-pill status-${execution.status}`}>{execution.status}</span></span></div>
              <div className="detail-row"><span className="detail-label">Priority</span><span className="detail-value"><span className={`priority-${execution.priority}`}>{execution.priority}</span></span></div>
              <div className="detail-row"><span className="detail-label">Progress</span><span className="detail-value"><div className="progress-bar" style={{ width: '100px', display: 'inline-block', marginRight: '8px' }}><div className="progress-fill" style={{ width: `${execution.progress_percent}%` }} /></div>{execution.progress_percent}%</span></div>
              <div className="detail-row"><span className="detail-label">Current Step</span><span className="detail-value">{execution.current_step || '-'}</span></div>
              <div className="detail-row"><span className="detail-label">Started</span><span className="detail-value">{execution.started_at ? new Date(execution.started_at).toLocaleString() : '-'}</span></div>
              <div className="detail-row"><span className="detail-label">Completed</span><span className="detail-value">{execution.completed_at ? new Date(execution.completed_at).toLocaleString() : '-'}</span></div>
              <div className="detail-row"><span className="detail-label">Duration</span><span className="detail-value">{execution.duration_ms ? `${(execution.duration_ms / 1000).toFixed(1)}s` : '-'}</span></div>
              {execution.error_message && <div className="detail-row"><span className="detail-label">Error</span><span className="detail-value" style={{ color: 'var(--status-red)' }}>{execution.error_message}</span></div>}
            </div>
          </div>
          <div className="card">
            <div className="detail-section">
              <h3 className="detail-section-title">Step Results ({execution.step_results.length})</h3>
              {execution.step_results.length > 0 ? (
                <div className="accordion">
                  {execution.step_results.map((step) => (
                    <div key={step.step_id} className="accordion-item">
                      <div className="accordion-header" onClick={() => toggleStep(step.step_id)}>
                        <span><strong>{step.step_id}</strong></span>
                        <span className={`status-pill status-${step.status}`}>{step.status}</span>
                      </div>
                      <div className={`accordion-content ${expandedSteps.includes(step.step_id) ? 'open' : ''}`}>
                        <div style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '8px' }}>
                          {step.started_at && <div>Started: {new Date(step.started_at).toLocaleString()}</div>}
                          {step.completed_at && <div>Completed: {new Date(step.completed_at).toLocaleString()}</div>}
                          {step.error_message && <div style={{ color: 'var(--status-red)' }}>Error: {step.error_message}</div>}
                        </div>
                        {step.output && <div className="json-viewer">{JSON.stringify(step.output, null, 2)}</div>}
                      </div>
                    </div>
                  ))}
                </div>
              ) : <div style={{ color: 'var(--text-muted)' }}>No step results yet</div>}
            </div>
          </div>
        </div>
      )}
      {activeTab === 'logs' && (
        <div className="card">
          <div className="filters-bar">
            <div className="filter-group"><label className="filter-label">Level</label><select className="input" value={logFilters.level || ''} onChange={(e) => setLogFilters({ ...logFilters, level: e.target.value as LogLevel || undefined })}><option value="">All Levels</option>{LOG_LEVEL_OPTIONS.map((l) => <option key={l} value={l}>{l}</option>)}</select></div>
          </div>
          {logs.length > 0 ? (
            <div>{logs.map((log) => (<div key={log.id} className={`log-entry ${log.level}`}><span className="log-timestamp">{new Date(log.timestamp).toLocaleTimeString()}</span><span className={`log-level`}>[{log.level}]</span><span>{log.message}</span></div>))}</div>
          ) : <div className="empty-state"><div className="empty-state-title">No logs found</div></div>}
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}