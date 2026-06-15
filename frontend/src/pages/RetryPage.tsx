import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_execution, cancel_execution, retry_execution } from '../api-client';
import type { PipelineExecutionResponse } from '../types';

export default function ExecutionDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [execution, setExecution] = useState<PipelineExecutionResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    const load = async () => {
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

  const handleCancel = async () => {
    if (!id || !window.confirm('Cancel this execution?')) return;
    setActionLoading(true);
    try {
      await cancel_execution(id);
      setToast('Execution cancelled');
      const data = await get_execution(id);
      setExecution(data);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleRetry = async () => {
    if (!id) return;
    setActionLoading(true);
    try {
      const newExec = await retry_execution(id);
      setToast('Execution retried');
      navigate(`/executions/${newExec.id}`);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) return <div className="loading">Loading execution...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!execution) return <div className="empty">Execution not found</div>;

  return (
    <div className="page">
      <div className="page-header">
        <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
        <h1>Execution Details</h1>
      </div>
      <div className="detail-card">
        <div className="detail-row"><strong>ID:</strong> {execution.id}</div>
        <div className="detail-row"><strong>Pipeline ID:</strong> {execution.pipeline_id}</div>
        <div className="detail-row"><strong>Status:</strong> <span className={`status-badge status-${execution.status}`}>{execution.status}</span></div>
        <div className="detail-row"><strong>Started At:</strong> {execution.started_at || '-'}</div>
        <div className="detail-row"><strong>Completed At:</strong> {execution.completed_at || '-'}</div>
        <div className="detail-row"><strong>Created At:</strong> {execution.created_at}</div>
        {execution.error_message && <div className="detail-row"><strong>Error:</strong> {execution.error_message}</div>}
        {execution.step_results && (
          <div className="detail-row">
            <strong>Step Results:</strong>
            <pre>{JSON.stringify(execution.step_results, null, 2)}</pre>
          </div>
        )}
      </div>
      <div className="detail-actions">
        <button className="btn btn-warning" onClick={handleCancel} disabled={actionLoading || execution.status === 'completed' || execution.status === 'cancelled'}>
          {actionLoading ? 'Processing...' : 'Cancel'}
        </button>
        <button className="btn btn-primary" onClick={handleRetry} disabled={actionLoading}>
          {actionLoading ? 'Processing...' : 'Retry'}
        </button>
      </div>
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}