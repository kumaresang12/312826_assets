import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_execution, cancel_execution, get_execution_logs } from '../api-client';
import type { ExecutionDetailResponse, ExecutionLogsResponse } from '../types';
export default function ExecutionDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [execution, setExecution] = useState<ExecutionDetailResponse | null>(null);
  const [logs, setLogs] = useState<ExecutionLogsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState(false);
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      setLoading(true);
      try {
        const [e, l] = await Promise.all([get_execution(id), get_execution_logs(id)]);
        setExecution(e);
        setLogs(l);
      } catch (e) { setError((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, [id]);
  const handleCancel = async () => {
    if (!id) return;
    setCancelling(true);
    try {
      await cancel_execution(id);
      setExecution(prev => prev ? { ...prev, status: 'cancelled' } : prev);
    } catch (e) { setError((e as Error).message); }
    finally { setCancelling(false); }
  };
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!execution) return <div className="error">Execution not found</div>;
  return (
    <>
      <div className="page-header">
        <div>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <h1 className="page-title">Execution {execution.id.slice(0, 8)}</h1>
        </div>
        {(execution.status === 'pending' || execution.status === 'running') && (
          <button className="btn btn-danger" onClick={handleCancel} disabled={cancelling}>{cancelling ? 'Cancelling...' : 'Cancel'}</button>
        )}
      </div>
      <div className="detail-grid">
        <div className="card"><h3>Details</h3>
          <div className="detail-row"><span>Status:</span><span className={`pill pill-${execution.status}`}>{execution.status}</span></div>
          <div className="detail-row"><span>Pipeline:</span><span>{execution.pipeline_id}</span></div>
          <div className="detail-row"><span>Started:</span><span>{execution.started_at ? new Date(execution.started_at).toLocaleString() : '-'}</span></div>
          <div className="detail-row"><span>Completed:</span><span>{execution.completed_at ? new Date(execution.completed_at).toLocaleString() : '-'}</span></div>
          {execution.error_message && <div className="detail-row error"><span>Error:</span><span>{execution.error_message}</span></div>}
        </div>
        {logs && logs.logs && logs.logs.length > 0 && (
          <div className="card"><h3>Logs</h3>
            <div className="logs-container">
              {logs.logs.map((log: { timestamp: string; level: string; message: string }, idx: number) => (
                <div key={idx} className={`log-entry log-${log.level}`}>
                  <span className="log-time">{new Date(log.timestamp).toLocaleTimeString()}</span>
                  <span className="log-level">{log.level}</span>
                  <span className="log-message">{log.message}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </>
  );
}