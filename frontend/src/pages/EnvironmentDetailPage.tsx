import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_environment, update_environment, list_deployments } from '../api-client';
import type { EnvironmentResponse, EnvironmentUpdateRequest, DeploymentResponse } from '../types';
import { ENVIRONMENT_STATUS_OPTIONS } from '../types';
export default function EnvironmentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [environment, setEnvironment] = useState<EnvironmentResponse | null>(null);
  const [deployments, setDeployments] = useState<DeploymentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editForm, setEditForm] = useState<EnvironmentUpdateRequest>({});
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      try {
        const env = await get_environment(id);
        setEnvironment(env);
        const deps = await list_deployments({ environment: env.type, page_size: 10 });
        setDeployments(deps.items);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  const openEdit = () => {
    if (!environment) return;
    setEditForm({
      name: environment.name,
      description: environment.description,
      status: environment.status,
      cloudfront_distribution_id: environment.cloudfront_distribution_id || '',
      domain_url: environment.domain_url || ''
    });
    setShowEditModal(true);
  };
  const handleEdit = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      const updated = await update_environment(id, editForm);
      setEnvironment(updated);
      setShowEditModal(false);
      setToast('Environment updated');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const formatDate = (d: string | null) => d ? new Date(d).toLocaleString() : '-';
  if (loading) return <div className="loading">Loading environment...</div>;
  if (error) return <div className="empty-state">Error: {error}</div>;
  if (!environment) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Environment: {environment.name}</h1>
        <div style={{ display: 'flex', gap: 12 }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-secondary" onClick={openEdit}>Edit</button>
        </div>
      </div>
      <div className="card" style={{ marginBottom: 24 }}>
        <div className="card-header">Environment Details</div>
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-item"><div className="detail-label">Name</div><div className="detail-value">{environment.name}</div></div>
            <div className="detail-item"><div className="detail-label">Type</div><div className="detail-value"><span className={`pill pill-${environment.type}`}>{environment.type}</span></div></div>
            <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value"><span className={`pill pill-${environment.status}`}>{environment.status}</span></div></div>
            <div className="detail-item"><div className="detail-label">Domain URL</div><div className="detail-value">{environment.domain_url ? <a href={environment.domain_url} target="_blank" rel="noopener noreferrer">{environment.domain_url}</a> : '-'}</div></div>
            <div className="detail-item"><div className="detail-label">Amplify App ID</div><div className="detail-value" style={{ fontFamily: 'monospace' }}>{environment.amplify_app_id}</div></div>
            <div className="detail-item"><div className="detail-label">Amplify Branch</div><div className="detail-value">{environment.amplify_branch}</div></div>
            <div className="detail-item"><div className="detail-label">CloudFront ID</div><div className="detail-value" style={{ fontFamily: 'monospace' }}>{environment.cloudfront_distribution_id || '-'}</div></div>
            <div className="detail-item"><div className="detail-label">Uptime</div><div className="detail-value">{environment.uptime_percentage !== null ? `${environment.uptime_percentage.toFixed(2)}%` : '-'}</div></div>
            <div className="detail-item"><div className="detail-label">Avg Response Time</div><div className="detail-value">{environment.avg_response_time_ms !== null ? `${environment.avg_response_time_ms}ms` : '-'}</div></div>
            <div className="detail-item"><div className="detail-label">Error Rate</div><div className="detail-value">{environment.error_rate_percentage !== null ? `${environment.error_rate_percentage.toFixed(2)}%` : '-'}</div></div>
            <div className="detail-item"><div className="detail-label">Last Deploy</div><div className="detail-value">{formatDate(environment.last_deployment_at)}</div></div>
            <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{formatDate(environment.created_at)}</div></div>
          </div>
          {environment.description && (
            <div style={{ marginTop: 16 }}>
              <div className="detail-label">Description</div>
              <div className="detail-value">{environment.description}</div>
            </div>
          )}
        </div>
      </div>
      <div className="card">
        <div className="card-header">Recent Deployments</div>
        <div className="card-body">
          {deployments.length === 0 ? (
            <div className="empty-state">No deployments for this environment</div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Number</th>
                  <th>Name</th>
                  <th>Status</th>
                  <th>Traffic</th>
                  <th>Created</th>
                </tr>
              </thead>
              <tbody>
                {deployments.map(d => (
                  <tr key={d.id} onClick={() => navigate(`/deployments/${d.id}`)} style={{ cursor: 'pointer' }}>
                    <td>{d.deployment_number}</td>
                    <td>{d.name}</td>
                    <td><span className={`pill pill-${d.status}`}>{d.status}</span></td>
                    <td>{d.traffic_percentage}%</td>
                    <td>{formatDate(d.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Edit Environment</span>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={editForm.name || ''} onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={editForm.description || ''} onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={editForm.status || ''} onChange={e => setEditForm(f => ({ ...f, status: e.target.value as EnvironmentUpdateRequest['status'] }))}>
                  {ENVIRONMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">CloudFront Distribution ID</label>
                <input className="form-input" value={editForm.cloudfront_distribution_id || ''} onChange={e => setEditForm(f => ({ ...f, cloudfront_distribution_id: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Domain URL</label>
                <input className="form-input" value={editForm.domain_url || ''} onChange={e => setEditForm(f => ({ ...f, domain_url: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}