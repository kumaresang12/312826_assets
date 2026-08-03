import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_deployment, update_deployment, rollback_deployment, list_incidents, list_metrics, create_incident, create_metric, delete_metric } from '../api-client';
import type { DeploymentResponse, DeploymentUpdate, IncidentResponse, MetricResponse, IncidentCreate, MetricCreate, DeploymentStatus, IncidentSeverity, MetricType } from '../types';
import { DEPLOYMENT_STATUS_OPTIONS, INCIDENT_SEVERITY_OPTIONS, METRIC_TYPE_OPTIONS } from '../types';
export default function DeploymentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [deployment, setDeployment] = useState<DeploymentResponse | null>(null);
  const [incidents, setIncidents] = useState<IncidentResponse[]>([]);
  const [metrics, setMetrics] = useState<MetricResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showRollbackModal, setShowRollbackModal] = useState(false);
  const [showIncidentModal, setShowIncidentModal] = useState(false);
  const [showMetricModal, setShowMetricModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [editForm, setEditForm] = useState<DeploymentUpdate>({});
  const [rollbackReason, setRollbackReason] = useState('');
  const [incidentForm, setIncidentForm] = useState<IncidentCreate>({ title: '', deployment_id: '', severity: 'P2' });
  const [metricForm, setMetricForm] = useState<MetricCreate>({ deployment_id: '', metric_type: 'tti', value: 0 });
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      try {
        setLoading(true);
        const [dep, inc, met] = await Promise.all([
          get_deployment(id),
          list_incidents({ deployment_id: id }),
          list_metrics({ deployment_id: id })
        ]);
        setDeployment(dep);
        setIncidents(inc.items);
        setMetrics(met.items);
        setIncidentForm(f => ({ ...f, deployment_id: id }));
        setMetricForm(f => ({ ...f, deployment_id: id }));
      } catch (e) {
        showToast((e as Error).message, 'error');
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
  const openEditModal = () => {
    if (!deployment) return;
    setEditForm({
      description: deployment.description,
      status: deployment.status,
      traffic_percentage: deployment.traffic_percentage,
      feature_flags: deployment.feature_flags
    });
    setShowEditModal(true);
  };
  const handleEdit = async () => {
    if (!id) return;
    try {
      setSubmitting(true);
      const updated = await update_deployment(id, editForm);
      setDeployment(updated);
      showToast('Deployment updated', 'success');
      setShowEditModal(false);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const handleRollback = async () => {
    if (!id) return;
    try {
      setSubmitting(true);
      const updated = await rollback_deployment(id, { reason: rollbackReason });
      setDeployment(updated);
      showToast('Deployment rolled back', 'success');
      setShowRollbackModal(false);
      setRollbackReason('');
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const handleCreateIncident = async () => {
    try {
      setSubmitting(true);
      await create_incident(incidentForm);
      const inc = await list_incidents({ deployment_id: id });
      setIncidents(inc.items);
      showToast('Incident logged', 'success');
      setShowIncidentModal(false);
      setIncidentForm({ title: '', deployment_id: id || '', severity: 'P2' });
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const handleCreateMetric = async () => {
    try {
      setSubmitting(true);
      await create_metric(metricForm);
      const met = await list_metrics({ deployment_id: id });
      setMetrics(met.items);
      showToast('Metric recorded', 'success');
      setShowMetricModal(false);
      setMetricForm({ deployment_id: id || '', metric_type: 'tti', value: 0 });
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const handleDeleteMetric = async (metricId: string) => {
    if (!window.confirm('Delete this metric?')) return;
    try {
      await delete_metric(metricId);
      setMetrics(m => m.filter(x => x.id !== metricId));
      showToast('Metric deleted', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const getStatusClass = (s: string) => {
    const map: Record<string, string> = { pending: 'pill-gray', in_progress: 'pill-blue', completed: 'pill-green', rolled_back: 'pill-orange', failed: 'pill-red' };
    return map[s] || 'pill-gray';
  };
  const getSeverityClass = (s: string) => {
    const map: Record<string, string> = { P0: 'pill-red', P1: 'pill-orange', P2: 'pill-yellow', P3: 'pill-gray' };
    return map[s] || 'pill-gray';
  };
  const formatDate = (d: string | null) => d ? new Date(d).toLocaleString() : '-';
  if (loading) return <div className="loading"><div className="spinner"></div>Loading...</div>;
  if (!deployment) return <div className="empty-state"><div className="empty-state-title">Deployment not found</div></div>;
  return (
    <div>
      <div className="detail-header">
        <div>
          <div className="detail-title">{deployment.version}</div>
          <div className="detail-meta">
            <span className="detail-meta-item">{deployment.deployment_number}</span>
            <span className={`pill ${getStatusClass(deployment.status)}`}>{deployment.status.replace('_', ' ')}</span>
            <span className="pill pill-gray">{deployment.environment}</span>
          </div>
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-secondary" onClick={openEditModal}>Edit</button>
          {deployment.status !== 'rolled_back' && deployment.status !== 'failed' && (
            <button className="btn btn-danger" onClick={() => setShowRollbackModal(true)}>Rollback</button>
          )}
        </div>
      </div>
      <div className="detail-grid">
        <div className="card">
          <div className="card-header"><h3 className="card-title">Details</h3></div>
          <div className="card-body">
            <div className="detail-row"><div className="detail-label">Scheduled At</div><div className="detail-value">{formatDate(deployment.scheduled_at)}</div></div>
            <div className="detail-row"><div className="detail-label">Completed At</div><div className="detail-value">{formatDate(deployment.completed_at)}</div></div>
            <div className="detail-row"><div className="detail-label">Traffic</div><div className="detail-value"><div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><div className="progress-bar"><div className="progress-fill" style={{ width: `${deployment.traffic_percentage}%` }}></div></div>{deployment.traffic_percentage}%</div></div></div>
            <div className="detail-row"><div className="detail-label">Feature Flags</div><div className="detail-value">{deployment.feature_flags || '-'}</div></div>
            <div className="detail-row"><div className="detail-label">Description</div><div className="detail-value">{deployment.description || '-'}</div></div>
            {deployment.rollback_reason && <div className="detail-row"><div className="detail-label">Rollback Reason</div><div className="detail-value" style={{ color: 'var(--danger)' }}>{deployment.rollback_reason}</div></div>}
          </div>
        </div>
      </div>
      <div className="card" style={{ marginBottom: 24 }}>
        <div className="card-header">
          <h3 className="card-title">Incidents ({incidents.length})</h3>
          <button className="btn btn-primary btn-sm" onClick={() => setShowIncidentModal(true)}>+ Log Incident</button>
        </div>
        <div className="card-body" style={{ padding: 0 }}>
          {incidents.length === 0 ? (
            <div className="empty-state"><div className="empty-state-title">No incidents</div></div>
          ) : (
            <table>
              <thead><tr><th>Incident #</th><th>Title</th><th>Severity</th><th>Status</th><th>Assignee</th><th>Created</th></tr></thead>
              <tbody>
                {incidents.map(i => (
                  <tr key={i.id}>
                    <td>{i.incident_number}</td>
                    <td>{i.title}</td>
                    <td><span className={`pill ${getSeverityClass(i.severity)}`}>{i.severity}</span></td>
                    <td><span className={`pill ${i.status === 'open' ? 'pill-red' : i.status === 'resolved' ? 'pill-green' : 'pill-yellow'}`}>{i.status}</span></td>
                    <td>{i.assignee || '-'}</td>
                    <td>{formatDate(i.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Metrics ({metrics.length})</h3>
          <button className="btn btn-primary btn-sm" onClick={() => setShowMetricModal(true)}>+ Record Metric</button>
        </div>
        <div className="card-body" style={{ padding: 0 }}>
          {metrics.length === 0 ? (
            <div className="empty-state"><div className="empty-state-title">No metrics recorded</div></div>
          ) : (
            <table>
              <thead><tr><th>Type</th><th>Value</th><th>Unit</th><th>Target</th><th>Recorded</th><th></th></tr></thead>
              <tbody>
                {metrics.map(m => (
                  <tr key={m.id}>
                    <td>{m.metric_type}</td>
                    <td><strong>{m.value}</strong></td>
                    <td>{m.unit || '-'}</td>
                    <td>{m.meets_target ? <span className="check-icon">✓</span> : <span className="x-icon">✗</span>}</td>
                    <td>{formatDate(m.recorded_at)}</td>
                    <td>
                      <button className="icon-btn danger" onClick={() => handleDeleteMetric(m.id)} title="Delete">
                        <svg width="18" height="18" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                      </button>
                    </td>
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
            <div className="modal-header"><h3 className="modal-title">Edit Deployment</h3><button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-input" value={editForm.status || ''} onChange={e => setEditForm(f => ({ ...f, status: e.target.value as DeploymentStatus }))}>{DEPLOYMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select>
              </div>
              <div className="form-group">
                <label className="form-label">Traffic %</label>
                <input type="number" className="form-input" min="0" max="100" value={editForm.traffic_percentage || 0} onChange={e => setEditForm(f => ({ ...f, traffic_percentage: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-input" value={editForm.description || ''} onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Feature Flags</label>
                <input type="text" className="form-input" value={editForm.feature_flags || ''} onChange={e => setEditForm(f => ({ ...f, feature_flags: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {showRollbackModal && (
        <div className="modal-overlay" onClick={() => setShowRollbackModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Rollback Deployment</h3><button className="modal-close" onClick={() => setShowRollbackModal(false)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Reason</label>
                <textarea className="form-input" value={rollbackReason} onChange={e => setRollbackReason(e.target.value)} placeholder="Why are you rolling back?" />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowRollbackModal(false)}>Cancel</button>
              <button className="btn btn-danger" onClick={handleRollback} disabled={submitting || !rollbackReason}>{submitting ? 'Rolling back...' : 'Confirm Rollback'}</button>
            </div>
          </div>
        </div>
      )}
      {showIncidentModal && (
        <div className="modal-overlay" onClick={() => setShowIncidentModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Log Incident</h3><button className="modal-close" onClick={() => setShowIncidentModal(false)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Title</label>
                <input type="text" className="form-input" value={incidentForm.title} onChange={e => setIncidentForm(f => ({ ...f, title: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Severity</label>
                <select className="form-input" value={incidentForm.severity} onChange={e => setIncidentForm(f => ({ ...f, severity: e.target.value as IncidentSeverity }))}>{INCIDENT_SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select>
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-input" value={incidentForm.description || ''} onChange={e => setIncidentForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Assignee</label>
                <input type="text" className="form-input" value={incidentForm.assignee || ''} onChange={e => setIncidentForm(f => ({ ...f, assignee: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowIncidentModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreateIncident} disabled={submitting || !incidentForm.title}>{submitting ? 'Logging...' : 'Log Incident'}</button>
            </div>
          </div>
        </div>
      )}
      {showMetricModal && (
        <div className="modal-overlay" onClick={() => setShowMetricModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Record Metric</h3><button className="modal-close" onClick={() => setShowMetricModal(false)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Metric Type</label>
                <select className="form-input" value={metricForm.metric_type} onChange={e => setMetricForm(f => ({ ...f, metric_type: e.target.value as MetricType }))}>{METRIC_TYPE_OPTIONS.map(m => <option key={m} value={m}>{m}</option>)}</select>
              </div>
              <div className="form-group">
                <label className="form-label required">Value</label>
                <input type="number" className="form-input" value={metricForm.value} onChange={e => setMetricForm(f => ({ ...f, value: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Unit</label>
                <input type="text" className="form-input" value={metricForm.unit || ''} onChange={e => setMetricForm(f => ({ ...f, unit: e.target.value }))} placeholder="e.g. ms, KB, %" />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowMetricModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreateMetric} disabled={submitting}>{submitting ? 'Recording...' : 'Record Metric'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}