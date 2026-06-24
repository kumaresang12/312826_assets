import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_execution } from '../api-client';
import type { ExecutionResponse, ExecutionStatus } from '../types';

function getStatusPill(s: ExecutionStatus) {
  const cls = s === 'queued' ? 'pill-gray' : s === 'running' ? 'pill-blue' : s === 'passed' ? 'pill-green' : s === 'failed' ? 'pill-red' : 'pill-yellow';
  return <span className={`pill ${cls}`}>{s}</span>;
}

function formatDuration(seconds: number | null): string {
  if (seconds === null) return '—';
  if (seconds < 60) return `${seconds}s`;
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) return `${h}h ${m}m ${s}s`;
  return `${m}m ${s}s`;
}

export default function ExecutionDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [execution, setExecution] = useState<ExecutionResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      if (!id) return;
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

  if (loading) return <div className="loading">Loading execution...</div>;
  if (error) return <div className="error-message">{error}</div>;
  if (!execution) return <div className="empty-state">Execution not found</div>;

  return (
    <div>
      <div className="card detail-card">
        <div className="detail-header">
          <div>
            <h1 className="detail-title">Execution {execution.execution_number}</h1>
            <p style={{ color: 'var(--color-text-muted)', marginTop: '0.25rem' }}>{execution.bundle_name}</p>
          </div>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
        </div>
        <div className="detail-grid">
          <div className="detail-item">
            <div className="detail-label">Status</div>
            <div className="detail-value">{getStatusPill(execution.status)}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Execution Type</div>
            <div className="detail-value">{execution.execution_type.replace('_', ' ')}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Canary Percentage</div>
            <div className="detail-value">{execution.canary_percentage}%</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Duration</div>
            <div className="detail-value">{formatDuration(execution.duration_seconds)}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Started At</div>
            <div className="detail-value">{execution.started_at ? new Date(execution.started_at).toLocaleString() : '—'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Completed At</div>
            <div className="detail-value">{execution.completed_at ? new Date(execution.completed_at).toLocaleString() : '—'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Tests Passed</div>
            <div className="detail-value" style={{ color: 'var(--color-success)' }}>{execution.test_passed}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Tests Failed</div>
            <div className="detail-value" style={{ color: 'var(--color-error)' }}>{execution.test_failed}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Created</div>
            <div className="detail-value">{new Date(execution.created_at).toLocaleString()}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Updated</div>
            <div className="detail-value">{new Date(execution.updated_at).toLocaleString()}</div>
          </div>
        </div>
        {execution.error_message && (
          <div style={{ marginTop: '1.5rem' }}>
            <div className="detail-label">Error Message</div>
            <div className="detail-value" style={{ color: 'var(--color-error)', background: '#fee2e2', padding: '0.75rem', borderRadius: 'var(--radius)' }}>{execution.error_message}</div>
          </div>
        )}
        {execution.notes && (
          <div style={{ marginTop: '1rem' }}>
            <div className="detail-label">Notes</div>
            <div className="detail-value">{execution.notes}</div>
          </div>
        )}
      </div>
    </div>
  );
}