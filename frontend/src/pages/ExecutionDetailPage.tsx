import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_execution, cancel_execution } from '../api-client';
import type { ExecutionResponse } from '../types';
export default function ExecutionDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [execution, setExecution] = useState<ExecutionResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState(false);
  useEffect(() => {
    if (!id) return;
    const load = async () => {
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
  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };
  const handleCancel = async () => {
    if (!id) return;
    setCancelling(true);
    try {
      const updated = await cancel_execution(id);
      setExecution(updated);
      showToast('Execution cancelled');
    } catch (e) {
      showToast((e as Error).message);
    } finally {
      setCancelling(false);
    }
  };
  const formatDate = (d: string | null) => d ? new Date(d).toLocaleString() : '-';
  const getStatusClass = (status: string) => `status-badge status-${status}`;
  if (loading) return <div className="loading">Loading execution...</div>;
  if (error) return <div className="error-message">{error}</div>;
  if (!execution) return <div className="error-message">Execution not found</div>;
  const canCancel = execution.status === 'pending' || execution.status === 'running';
  return (
    <div className="detail-page">
      <div className="page-header">
        <h1 className="page-title">Execution {execution.execution_number}</h1>
        <div className="actions-row">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          {canCancel && (
            <button className="btn btn-danger" onClick={handleCancel} disabled={cancelling}>
              {cancelling ? 'Cancelling...' : '⏹️ Cancel'}
            </button>
          )}
        </div>
      </div>
      <div className="card detail-section">
        <div className="card-header">Execution Details</div>
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-item">
              <div className="detail-label">ID</div>
              <div className="detail-value">{execution.id}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Execution #</div>
              <div className="detail-value">{execution.execution_number}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Pipeline</div>
              <div className="detail-value">
                <span onClick={() => navigate(`/pipelines/${execution.pipeline_id}`)} style={{ cursor: 'pointer', color: 'var(--color-primary)' }}>
                  {execution.pipeline_name}
                </span>
              </div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Status</div>
              <div className="detail-value"><span className={getStatusClass(execution.status)}>{execution.status}</span></div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Started At</div>
              <div className="detail-value">{formatDate(execution.started_at)}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Finished At</div>
              <div className="detail-value">{formatDate(execution.finished_at)}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Duration</div>
              <div className="detail-value">{execution.duration_seconds != null ? `${execution.duration_seconds} seconds` : '-'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Created At</div>
              <div className="detail-value">{formatDate(execution.created_at)}</div>
            </div>
          </div>
        </div>
      </div>
      {execution.logs && (
        <div className="card">
          <div className="card-header">Logs</div>
          <div className="card-body">
            <div className="detail-value mono">{execution.logs}</div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}