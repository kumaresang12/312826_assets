import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_execution_logs } from '../api-client';
import type { ExecutionLogEntry, ExecutionLogsParams } from '../types';
import { LOG_LEVEL_OPTIONS } from '../types';
export default function LogsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [logs, setLogs] = useState<ExecutionLogEntry[]>([]);
  const [total, setTotal] = useState(0);
  const [params, setParams] = useState<ExecutionLogsParams>({ page: 1, page_size: 100 });
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      setLoading(true);
      try {
        const res = await get_execution_logs(id, params);
        setLogs(res.items);
        setTotal(res.total);
      } catch (e) { setToast((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, [id, params]);
  return (
    <>
      <a className="back-link" onClick={() => navigate(`/executions/${id}`)}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>Back to Execution</a>
      <div className="page-header">
        <div><h1 className="page-title">Execution Logs</h1><p className="page-subtitle">{total} log entries</p></div>
      </div>
      <div className="filters">
        <div className="filter-group"><label className="filter-label">Level</label><select className="filter-input" value={params.level || ''} onChange={e => setParams(p => ({ ...p, level: e.target.value as ExecutionLogsParams['level'] || undefined, page: 1 }))}><option value="">All Levels</option>{LOG_LEVEL_OPTIONS.map(l => <option key={l} value={l}>{l}</option>)}</select></div>
      </div>
      <div className="card">
        <div className="card-body" style={{ maxHeight: 600, overflow: 'auto', padding: 0 }}>
          {loading ? <div className="empty-state"><p className="empty-text">Loading...</p></div> : logs.length === 0 ? <div className="empty-state"><p className="empty-text">No logs found</p></div> : logs.map((log, i) => (
            <div key={i} className={`log-entry ${log.level}`}>
              <span className="log-timestamp">{new Date(log.timestamp).toLocaleString()}</span>
              <span className="log-level">{log.level}</span>
              {log.stage && <span style={{ color: 'var(--text-muted)', marginRight: 12 }}>[{log.stage}]</span>}
              <span>{log.message}</span>
            </div>
          ))}
        </div>
        {total > 0 && <div className="pagination"><div className="pagination-info">Showing {logs.length} of {total}</div><div className="pagination-controls"><button className="pagination-btn" disabled={params.page === 1} onClick={() => setParams(p => ({ ...p, page: (p.page || 1) - 1 }))}>Previous</button><button className="pagination-btn" disabled={logs.length < (params.page_size || 100)} onClick={() => setParams(p => ({ ...p, page: (p.page || 1) + 1 }))}>Next</button></div></div>}
      </div>
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </>
  );
}