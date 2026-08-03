import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_deployment, update_deployment, delete_deployment } from '../api-client';
import type { DeploymentResponse, DeploymentUpdate, DeploymentStatus, Environment } from '../types';
import { DEPLOYMENT_STATUS_OPTIONS, ENVIRONMENT_OPTIONS } from '../types';
export default function DeploymentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [deployment, setDeployment] = useState<DeploymentResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showEdit, setShowEdit] = useState(false);
  const [editForm, setEditForm] = useState<DeploymentUpdate>({});
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      try {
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
  const openEdit = () => {
    if (!deployment) return;
    setEditForm({
      version: deployment.version,
      environment: deployment.environment,
      status: deployment.status,
      rollout_percentage: deployment.rollout_percentage,
      error_rate: deployment.error_rate || undefined,
      api_latency_ms: deployment.api_latency_ms || undefined,
      notes: deployment.notes || '',
    });
    setShowEdit(true);
  };
  const handleEdit = async () => {
    if (!id) return;
    try {
      const updated = await update_deployment(id, editForm);
      setDeployment(updated);
      setShowEdit(false);
      setToast('Deployment updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async () => {
    if (!id || !window.confirm('Are you sure you want to delete this deployment?')) return;
    try {
      await delete_deployment(id);
      setToast('Deployment deleted');
      navigate('/deployments');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const statusClass = (status: DeploymentStatus) => {
    switch (status) {
      case 'scheduled': return 'pill-gray';
      case 'in_progress': return 'pill-blue';
      case 'completed': return 'pill-green';
      case 'rolled_back': return 'pill-orange';
      case 'failed': return 'pill-red';
    }
  };
  const envClass = (env: Environment) => {
    switch (env) {
      case 'development': return 'pill-gray';
      case 'staging': return 'pill-yellow';
      case 'production': return 'pill-green';
    }
  };
  const showWarning = deployment && ((deployment.error_rate != null && deployment.error_rate > 1) || (deployment.api_latency_ms != null && deployment.api_latency_ms > 2000));
  if (loading) return <div className="loading">Loading deployment...</div>;
  if (error) return <div className="empty-state">Error: {error}</div>;
  if (!deployment) return <div className="empty-state">Deployment not found</div>;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">{deployment.deployment_number}: {deployment.version}</h1>
      </div>
      {showWarning && (
        <div className="warning-banner">
          ⚠️ Warning: High error rate or latency detected. Consider rollback.
        </div>
      )}
      <div className="card">
        <div className="detail-grid">
          <div className="detail-item">
            <div className="detail-label">Status</div>
            <div className="detail-value"><span className={`pill ${statusClass(deployment.status)}`}>{deployment.status}</span></div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Environment</div>
            <div className="detail-value"><span className={`pill ${envClass(deployment.environment)}`}>{deployment.environment}</span></div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Version</div>
            <div className="detail-value">{deployment.version}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Rollout Percentage</div>
            <div className="detail-value">{deployment.rollout_percentage}%</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Error Rate</div>
            <div className="detail-value">{deployment.error_rate != null ? `${deployment.error_rate}%` : '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">API Latency</div>
            <div className="detail-value">{deployment.api_latency_ms != null ? `${deployment.api_latency_ms}ms` : '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Deployed At</div>
            <div className="detail-value">{deployment.deployed_at ? new Date(deployment.deployed_at).toLocaleString() : '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Created</div>
            <div className="detail-value">{new Date(deployment.created_at).toLocaleString()}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Updated</div>
            <div className="detail-value">{new Date(deployment.updated_at).toLocaleString()}</div>
          </div>
        </div>
        {deployment.notes && (
          <div style={{ marginTop: '1.5rem' }}>
            <div className="detail-label">Notes</div>
            <div className="detail-value">{deployment.notes}</div>
          </div>
        )}
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-primary" onClick={openEdit}>Edit</button>
          <button className="btn btn-danger" onClick={handleDelete}>Delete</button>
        </div>
      </div>
      {showEdit && (
        <div className="modal-overlay" onClick={() => setShowEdit(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Deployment</h2>
              <button className="modal-close" onClick={() => setShowEdit(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Version</label>
                <input className="form-input" value={editForm.version || ''} onChange={e => setEditForm(p => ({ ...p, version: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Environment</label>
                <select className="form-select" value={editForm.environment || ''} onChange={e => setEditForm(p => ({ ...p, environment: e.target.value as Environment }))}>
                  {ENVIRONMENT_OPTIONS.map(env => <option key={env} value={env}>{env}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Status</label>
                <select className="form-select" value={editForm.status || ''} onChange={e => setEditForm(p => ({ ...p, status: e.target.value as DeploymentStatus }))}>
                  {DEPLOYMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Rollout Percentage</label>
                <input className="form-input" type="number" min="0" max="100" value={editForm.rollout_percentage ?? ''} onChange={e => setEditForm(p => ({ ...p, rollout_percentage: e.target.value ? Number(e.target.value) : undefined }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Error Rate (%)</label>
                <input className="form-input" type="number" min="0" max="100" step="0.01" value={editForm.error_rate ?? ''} onChange={e => setEditForm(p => ({ ...p, error_rate: e.target.value ? Number(e.target.value) : undefined }))} />
              </div>
              <div className="form-group">
                <label className="form-label">API Latency (ms)</label>
                <input className="form-input" type="number" min="0" value={editForm.api_latency_ms ?? ''} onChange={e => setEditForm(p => ({ ...p, api_latency_ms: e.target.value ? Number(e.target.value) : undefined }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={editForm.notes || ''} onChange={e => setEditForm(p => ({ ...p, notes: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEdit(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit}>Save Changes</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}