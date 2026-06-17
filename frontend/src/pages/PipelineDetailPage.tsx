import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_pipeline, cancel_pipeline, retry_pipeline } from '../api-client';
import type { Pipeline } from '../types';

function getStatusPillClass(status: string): string {
  switch (status) {
    case 'pending': return 'pill pill-gray';
    case 'running': return 'pill pill-blue';
    case 'success': return 'pill pill-green';
    case 'failed': return 'pill pill-red';
    case 'cancelled': return 'pill pill-orange';
    default: return 'pill';
  }
}

export default function PipelineDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [pipeline, setPipeline] = useState<Pipeline | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionPending, setActionPending] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    const load = async () => {
      setLoading(true);
      try {
        const data = await get_pipeline(id);
        setPipeline(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const handleCancel = async () => {
    if (!id || !window.confirm('Cancel this pipeline?')) return;
    setActionPending(true);
    try {
      const updated = await cancel_pipeline(id);
      setPipeline(updated);
      setToast('Pipeline cancelled');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setActionPending(false);
    }
  };

  const handleRetry = async () => {
    if (!id) return;
    setActionPending(true);
    try {
      const newPipeline = await retry_pipeline(id);
      setToast('Pipeline retried');
      navigate(`/pipelines/${newPipeline.id}`);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setActionPending(false);
    }
  };

  const formatDuration = (seconds: number | null): string => {
    if (seconds === null) return '-';
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return mins > 0 ? `${mins}m ${secs}s` : `${secs}s`;
  };

  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="empty-state"><div className="empty-state-title">Error: {error}</div></div>;
  if (!pipeline) return <div className="empty-state"><div className="empty-state-title">Pipeline not found</div></div>;

  const canCancel = pipeline.status === 'pending' || pipeline.status === 'running';
  const canRetry = pipeline.status === 'failed' || pipeline.status === 'cancelled';

  return (
    <div className="detail-page">
      <div className="detail-header">
        <div>
          <h1 className="detail-title">Pipeline #{pipeline.pipeline_number}</h1>
          <span className={getStatusPillClass(pipeline.status)}>{pipeline.status}</span>
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          {canCancel && (
            <button className="btn btn-danger" disabled={actionPending} onClick={handleCancel}>
              {actionPending ? 'Cancelling...' : 'Cancel'}
            </button>
          )}
          {canRetry && (
            <button className="btn btn-primary" disabled={actionPending} onClick={handleRetry}>
              {actionPending ? 'Retrying...' : 'Retry'}
            </button>
          )}
        </div>
      </div>
      <div className="card detail-card">
        <div className="detail-grid">
          <div className="detail-field">
            <div className="detail-label">Project</div>
            <div className="detail-value">{pipeline.project_name}</div>
          </div>
          <div className="detail-field">
            <div className="detail-label">Branch</div>
            <div className="detail-value"><code>{pipeline.branch}</code></div>
          </div>
          <div className="detail-field">
            <div className="detail-label">Commit SHA</div>
            <div className="detail-value"><code>{pipeline.commit_sha}</code></div>
          </div>
          <div className="detail-field">
            <div className="detail-label">Trigger Type</div>
            <div className="detail-value">{pipeline.trigger_type}</div>
          </div>
          <div className="detail-field">
            <div className="detail-label">Duration</div>
            <div className="detail-value">{formatDuration(pipeline.duration_seconds)}</div>
          </div>
          <div className="detail-field">
            <div className="detail-label">Created</div>
            <div className="detail-value">{new Date(pipeline.created_at).toLocaleString()}</div>
          </div>
          <div className="detail-field">
            <div className="detail-label">Started</div>
            <div className="detail-value">{pipeline.started_at ? new Date(pipeline.started_at).toLocaleString() : '-'}</div>
          </div>
          <div className="detail-field">
            <div className="detail-label">Finished</div>
            <div className="detail-value">{pipeline.finished_at ? new Date(pipeline.finished_at).toLocaleString() : '-'}</div>
          </div>
        </div>
        {pipeline.commit_message && (
          <div className="detail-field" style={{ marginTop: '1.5rem' }}>
            <div className="detail-label">Commit Message</div>
            <div className="detail-value">{pipeline.commit_message}</div>
          </div>
        )}
        {pipeline.logs && (
          <div className="logs-container">
            <div className="logs-title">Build Logs</div>
            <pre className="logs-content">{pipeline.logs}</pre>
          </div>
        )}
      </div>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}