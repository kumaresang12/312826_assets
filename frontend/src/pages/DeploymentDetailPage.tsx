import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_deployment, rollback_deployment, promote_deployment } from '../api-client';
import type { DeploymentResponse } from '../types';
export default function DeploymentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [deployment, setDeployment] = useState<DeploymentResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        setLoading(true);
        const data = await get_deployment(id);
        setDeployment(data);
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
  const handleRollback = async () => {
    if (!deployment || !window.confirm('Are you sure you want to rollback this deployment?')) return;
    setActionLoading('rollback');
    try {
      const updated = await rollback_deployment(deployment.id);
      setDeployment(updated);
      setToast('Rollback initiated');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setActionLoading(null);
    }
  };
  const handlePromote = async () => {
    if (!deployment || !window.confirm('Are you sure you want to promote this canary to stable?')) return;
    setActionLoading('promote');
    try {
      const updated = await promote_deployment(deployment.id);
      setDeployment(updated);
      setToast('Deployment promoted to stable');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setActionLoading(null);
    }
  };
  if (loading) {
    return <div className="loading"><div className="spinner"></div>Loading deployment...</div>;
  }
  if (error) {
    return <div className="error-message">{error}</div>;
  }
  if (!deployment) {
    return <div className="error-message">Deployment not found</div>;
  }
  const canRollback = ['in_progress', 'canary', 'stable', 'failed'].includes(deployment.status);
  const canPromote = deployment.status === 'canary';
  return (
    <div className="detail-page">
      <div className="detail-header">
        <div>
          <h1 className="detail-title">Deployment</h1>
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginTop: '8px' }}>
            <span className={`pill pill-${deployment.status}`}>{deployment.status}</span>
            <span className={`badge badge-${deployment.deployment_type}`}>{deployment.deployment_type}</span>
          </div>
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          {canRollback && (
            <button
              className="btn btn-warning"
              onClick={handleRollback}
              disabled={actionLoading === 'rollback'}
            >
              {actionLoading === 'rollback' ? 'Rolling back...' : 'Rollback'}
            </button>
          )}
          {canPromote && (
            <button
              className="btn btn-success"
              onClick={handlePromote}
              disabled={actionLoading === 'promote'}
            >
              {actionLoading === 'promote' ? 'Promoting...' : 'Promote to Stable'}
            </button>
          )}
        </div>
      </div>
      <div className="card">
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-item">
              <div className="detail-item-label">Deployment ID</div>
              <div className="detail-item-value">{deployment.id}</div>
            </div>
            <div className="detail-item">
              <div className="detail-item-label">Service</div>
              <div className="detail-item-value">{deployment.service_name}</div>
            </div>
            <div className="detail-item">
              <div className="detail-item-label">Image Tag</div>
              <div className="detail-item-value">{deployment.image_tag}</div>
            </div>
            <div className="detail-item">
              <div className="detail-item-label">Deployment Type</div>
              <div className="detail-item-value">
                <span className={`badge badge-${deployment.deployment_type}`}>{deployment.deployment_type}</span>
              </div>
            </div>
            <div className="detail-item">
              <div className="detail-item-label">Canary Weight</div>
              <div className="detail-item-value">{deployment.canary_weight !== null ? `${deployment.canary_weight}%` : '-'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-item-label">Status</div>
              <div className="detail-item-value">
                <span className={`pill pill-${deployment.status}`}>{deployment.status}</span>
              </div>
            </div>
            <div className="detail-item">
              <div className="detail-item-label">Error Rate</div>
              <div className="detail-item-value">{deployment.error_rate !== null ? `${deployment.error_rate.toFixed(2)}%` : '-'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-item-label">P99 Latency</div>
              <div className="detail-item-value">{deployment.latency_p99_ms !== null ? `${deployment.latency_p99_ms}ms` : '-'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-item-label">Description</div>
              <div className="detail-item-value">{deployment.description || '-'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-item-label">Started At</div>
              <div className="detail-item-value">{deployment.started_at ? new Date(deployment.started_at).toLocaleString() : '-'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-item-label">Completed At</div>
              <div className="detail-item-value">{deployment.completed_at ? new Date(deployment.completed_at).toLocaleString() : '-'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-item-label">Created At</div>
              <div className="detail-item-value">{new Date(deployment.created_at).toLocaleString()}</div>
            </div>
          </div>
        </div>
      </div>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}