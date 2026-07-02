import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_execution, cancel_execution, retry_execution, list_validation_results } from '../api-client';
import type { Execution, ValidationResult } from '../types';
function getStatusClass(status: string): string {
  const map: Record<string, string> = { running: 'pill-running', completed: 'pill-completed', failed: 'pill-failed', cancelled: 'pill-cancelled', passed: 'pill-passed', warning: 'pill-warning' };
  return map[status] || 'pill-info';
}
function formatDuration(seconds: number | null): string {
  if (seconds === null) return '-';
  if (seconds < 1) return '< 1s';
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}
export default function ExecutionDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [execution, setExecution] = useState<Execution | null>(null);
  const [validations, setValidations] = useState<ValidationResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [actionPending, setActionPending] = useState<string | null>(null);
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const [e, v] = await Promise.all([get_execution(id), list_validation_results({ execution_id: id, page_size: 50 })]);
      setExecution(e);
      setValidations(v.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(); }, [id]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleCancel = async () => {
    if (!execution || !window.confirm('Cancel this execution?')) return;
    setActionPending('cancel');
    try {
      const updated = await cancel_execution(execution.id);
      setExecution(updated);
      setToast('Execution cancelled');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setActionPending(null);
    }
  };
  const handleRetry = async () => {
    if (!execution) return;
    setActionPending('retry');
    try {
      const newExec = await retry_execution(execution.id);
      setToast('Retry started');
      navigate(`/executions/${newExec.id}`);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setActionPending(null);
    }
  };
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="card" style={{ color: 'var(--color-error)' }}>Error: {error}</div>;
  if (!execution) return <div className="card">Execution not found</div>;
  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate('/executions')}>← Back</button>
          <h1 className="page-title">Execution {execution.execution_number}</h1>
          <span className={`pill ${getStatusClass(execution.status)}`}>{execution.status}</span>
        </div>
        <div className="actions">
          {execution.status === 'running' && <button className="btn btn-warning" onClick={handleCancel} disabled={actionPending === 'cancel'}>{actionPending === 'cancel' ? 'Cancelling...' : '⏹️ Cancel'}</button>}
          {execution.status === 'failed' && <button className="btn btn-primary" onClick={handleRetry} disabled={actionPending === 'retry'}>{actionPending === 'retry' ? 'Retrying...' : '🔄 Retry'}</button>}
        </div>
      </div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Pipeline</div><div className="detail-value">{execution.pipeline_name}</div></div>
          <div className="detail-item"><div className="detail-label">Started</div><div className="detail-value">{new Date(execution.started_at).toLocaleString()}</div></div>
          <div className="detail-item"><div className="detail-label">Completed</div><div className="detail-value">{execution.completed_at ? new Date(execution.completed_at).toLocaleString() : '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Duration</div><div className="detail-value">{formatDuration(execution.duration_seconds)}</div></div>
          <div className="detail-item"><div className="detail-label">Records Extracted</div><div className="detail-value">{execution.records_extracted.toLocaleString()}</div></div>
          <div className="detail-item"><div className="detail-label">Records Transformed</div><div className="detail-value">{execution.records_transformed.toLocaleString()}</div></div>
          <div className="detail-item"><div className="detail-label">Records Loaded</div><div className="detail-value">{execution.records_loaded.toLocaleString()}</div></div>
          <div className="detail-item"><div className="detail-label">Records Failed</div><div className="detail-value" style={{ color: execution.records_failed > 0 ? 'var(--color-error)' : 'inherit' }}>{execution.records_failed.toLocaleString()}</div></div>
        </div>
        {execution.error_message && <div style={{ marginTop: '1rem', padding: '0.75rem', background: '#fee2e2', borderRadius: 'var(--radius)', color: '#991b1b' }}><strong>Error:</strong> {execution.error_message}</div>}
      </div>
      <div className="card">
        <h2 className="section-title">Validation Results</h2>
        {validations.length === 0 ? (
          <div className="empty-state"><p>No validation results</p></div>
        ) : (
          <div className="table-container">
            <table>
              <thead><tr><th>Type</th><th>Collection</th><th>Status</th><th>Source Value</th><th>Target Value</th><th>Discrepancies</th><th>Validated At</th></tr></thead>
              <tbody>
                {validations.map(v => (
                  <tr key={v.id}>
                    <td>{v.validation_type.replace(/_/g, ' ')}</td>
                    <td>{v.target_collection}</td>
                    <td><span className={`pill ${getStatusClass(v.status)}`}>{v.status}</span></td>
                    <td>{v.source_value || '-'}</td>
                    <td>{v.target_value || '-'}</td>
                    <td style={{ color: v.discrepancy_count > 0 ? 'var(--color-error)' : 'inherit' }}>{v.discrepancy_count}</td>
                    <td>{new Date(v.validated_at).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}