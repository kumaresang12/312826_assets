import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { get_execution, cancel_execution } from '../api-client';
import { ExecutionDetailResponse } from '../types';
function formatDate(dateStr: string | null): string {
  if (!dateStr) return '-';
  return new Date(dateStr).toLocaleString();
}
function formatDuration(seconds: number | null): string {
  if (seconds === null) return '-';
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  if (mins === 0) return `${secs}s`;
  return `${mins}m ${secs}s`;
}
function getStatusPill(status: string): string {
  const map: Record<string, string> = {
    pending: 'pill pill-yellow',
    running: 'pill pill-blue',
    completed: 'pill pill-green',
    failed: 'pill pill-red',
    cancelled: 'pill pill-gray',
  };
  return map[status] || 'pill pill-gray';
}
export default function ExecutionDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [execution, setExecution] = useState<ExecutionDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [logsOpen, setLogsOpen] = useState(true);
  const [cancelling, setCancelling] = useState(false);
  useEffect(() => {
    const load = async () => {
      if (!id) return;
      setLoading(true);
      setError(null);
      try {
        const data = await get_execution(id);
        setExecution(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const handleCancel = async () => {
    if (!execution) return;
    if (!window.confirm(`Are you sure you want to cancel execution ${execution.execution_number}?`)) return;
    setCancelling(true);
    try {
      const updated = await cancel_execution(execution.id);
      setExecution({ ...execution, status: updated.status });
      showToast('Execution cancelled', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setCancelling(false);
    }
  };
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="empty-state text-danger">{error}</div>;
  if (!execution) return <div className="empty-state">Execution not found</div>;
  const canCancel = execution.status === 'pending' || execution.status === 'running';
  return (
    <div>
      <Link to="/executions" className="back-link">← Back to Executions</Link>
      <div className="page-header">
        <h1 className="page-title">Execution {execution.execution_number}</h1>
        <div className="actions">
          <Link to={`/jobs/${execution.job_id}`} className="btn btn-secondary">View Job</Link>
          {canCancel && (
            <button className="btn btn-danger" onClick={handleCancel} disabled={cancelling}>
              {cancelling ? 'Cancelling...' : 'Cancel Execution'}
            </button>
          )}
        </div>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div>
            <div className="detail-item">
              <div className="detail-label">Job Name</div>
              <div className="detail-value">{execution.job_name}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Status</div>
              <div className="detail-value"><span className={getStatusPill(execution.status)}>{execution.status}</span></div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Trigger Type</div>
              <div className="detail-value">{execution.trigger_type}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Started</div>
              <div className="detail-value">{formatDate(execution.started_at)}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Completed</div>
              <div className="detail-value">{formatDate(execution.completed_at)}</div>
            </div>
          </div>
          <div>
            <div className="detail-item">
              <div className="detail-label">Duration</div>
              <div className="detail-value">{formatDuration(execution.duration_seconds)}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Records Processed</div>
              <div className="detail-value">
                {execution.records_processed !== null ? execution.records_processed.toLocaleString() : '-'}
              </div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Throughput</div>
              <div className="detail-value">
                {execution.throughput_records_per_sec !== null
                  ? `${execution.throughput_records_per_sec.toFixed(2)} records/sec`
                  : '-'}
              </div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Worker Count</div>
              <div className="detail-value">{execution.worker_count ?? '-'}</div>
            </div>
          </div>
          <div>
            <div className="detail-item">
              <div className="detail-label">Peak Memory</div>
              <div className="detail-value">
                {execution.peak_memory_gb !== null ? `${execution.peak_memory_gb.toFixed(2)} GB` : '-'}
              </div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Avg CPU</div>
              <div className="detail-value">
                {execution.avg_cpu_percent !== null ? `${execution.avg_cpu_percent.toFixed(1)}%` : '-'}
              </div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Created</div>
              <div className="detail-value">{formatDate(execution.created_at)}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Updated</div>
              <div className="detail-value">{formatDate(execution.updated_at)}</div>
            </div>
          </div>
        </div>
        {execution.error_message && (
          <div style={{ marginTop: '1rem', padding: '1rem', background: '#fee2e2', borderRadius: 'var(--radius)' }}>
            <strong>Error:</strong> {execution.error_message}
          </div>
        )}
      </div>
      {execution.runtime_parameters && Object.keys(execution.runtime_parameters).length > 0 && (
        <div className="card">
          <h2 style={{ marginBottom: '1rem', fontSize: '1.125rem' }}>Runtime Parameters</h2>
          <pre style={{ background: 'var(--gray-100)', padding: '1rem', borderRadius: 'var(--radius)', overflow: 'auto' }}>
            {JSON.stringify(execution.runtime_parameters, null, 2)}
          </pre>
        </div>
      )}
      <div className="card">
        <div className="collapsible-header" onClick={() => setLogsOpen(!logsOpen)}>
          <h2 style={{ fontSize: '1.125rem', margin: 0 }}>Execution Logs</h2>
          <span>{logsOpen ? '▼' : '▶'}</span>
        </div>
        {logsOpen && (
          <div className="logs-container">
            {execution.logs && execution.logs.length > 0 ? (
              execution.logs.map((log, idx) => <p key={idx}>{log}</p>)
            ) : (
              <p style={{ color: 'var(--gray-400)' }}>No logs available</p>
            )}
          </div>
        )}
      </div>
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}