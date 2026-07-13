import { useState, useEffect } from 'react';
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
    const loadData = async () => {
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
    
    loadData();
  }, [id]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleCancel = async () => {
    if (!execution || !window.confirm('Are you sure you want to cancel this execution?')) return;
    setCancelling(true);
    try {
      const updated = await cancel_execution(execution.id);
      setExecution(updated);
      setToast('Execution cancelled successfully');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setCancelling(false);
    }
  };

  const formatDuration = (seconds: number | null) => {
    if (!seconds) return '-';
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}m ${remainingSeconds}s`;
  };

  if (loading) {
    return (
      <div className="page-content">
        <div className="loading">Loading execution details...</div>
      </div>
    );
  }

  if (error || !execution) {
    return (
      <div className="page-content">
        <div className="error">{error || 'Execution not found'}</div>
      </div>
    );
  }

  const canCancel = execution.status === 'pending' || execution.status === 'running';

  return (
    <div className="page-content">
      <div className="page-header">
        <h1 className="page-title">Execution {execution.execution_number}</h1>
        <div className="page-actions">
          <button className="btn btn-secondary" onClick={() => navigate('/executions')}>
            Back
          </button>
          {canCancel && (
            <button 
              className="btn btn-danger" 
              onClick={handleCancel}
              disabled={cancelling}
            >
              {cancelling ? 'Cancelling...' : 'Cancel'}
            </button>
          )}
        </div>
      </div>

      <div className="detail-grid">
        <div className="detail-field">
          <div className="detail-label">ID</div>
          <div className="detail-value">{execution.id}</div>
        </div>
        <div className="detail-field">
          <div className="detail-label">Execution Number</div>
          <div className="detail-value">{execution.execution_number}</div>
        </div>
        <div className="detail-field">
          <div className="detail-label">Pipeline ID</div>
          <div className="detail-value">{execution.pipeline_id}</div>
        </div>
        <div className="detail-field">
          <div className="detail-label">Trigger</div>
          <div className="detail-value">{execution.trigger}</div>
        </div>
        <div className="detail-field">
          <div className="detail-label">Status</div>
          <div className="detail-value">
            <span className={`status-pill status-${execution.status}`}>
              {execution.status}
            </span>
          </div>
        </div>
        <div className="detail-field">
          <div className="detail-label">Branch</div>
          <div className="detail-value">{execution.branch || '-'}</div>
        </div>
        <div className="detail-field">
          <div className="detail-label">Commit SHA</div>
          <div className="detail-value">{execution.commit_sha || '-'}</div>
        </div>
        <div className="detail-field">
          <div className="detail-label">Tag</div>
          <div className="detail-value">{execution.tag || '-'}</div>
        </div>
        <div className="detail-field">
          <div className="detail-label">Started At</div>
          <div className="detail-value">{new Date(execution.started_at).toLocaleString()}</div>
        </div>
        <div className="detail-field">
          <div className="detail-label">Completed At</div>
          <div className="detail-value">
            {execution.completed_at 
              ? new Date(execution.completed_at).toLocaleString() 
              : '-'
            }
          </div>
        </div>
        <div className="detail-field">
          <div className="detail-label">Duration</div>
          <div className="detail-value">{formatDuration(execution.duration_seconds)}</div>
        </div>
        <div className="detail-field">
          <div className="detail-label">Created</div>
          <div className="detail-value">{new Date(execution.created_at).toLocaleString()}</div>
        </div>
        <div className="detail-field">
          <div className="detail-label">Updated</div>
          <div className="detail-value">{new Date(execution.updated_at).toLocaleString()}</div>
        </div>
      </div>

      {execution.build_logs && (
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Build Logs</h2>
          </div>
          <div className="card-content">
            <div className="logs">{execution.build_logs}</div>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">{toast}</div>
      )}
    </div>
  );
}