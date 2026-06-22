import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_application, update_application, list_deployments, create_deployment, update_deployment, rollback_deployment } from '../api-client';
import { APPLICATION_STATUS_OPTIONS, COMPLEXITY_OPTIONS, DEPLOYMENT_TYPE_OPTIONS, TARGET_PLATFORM_OPTIONS, ENVIRONMENT_OPTIONS } from '../types';
import type { ApplicationResponse, ApplicationUpdate, DeploymentResponse, DeploymentCreate, DeploymentUpdate, ApplicationStatus, Complexity, DeploymentType, TargetPlatform, DeploymentStatus, Environment } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function ApplicationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [app, setApp] = useState<ApplicationResponse | null>(null);
  const [deployments, setDeployments] = useState<DeploymentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeployModal, setShowDeployModal] = useState(false);
  const [showRollbackModal, setShowRollbackModal] = useState(false);
  const [editingDep, setEditingDep] = useState<DeploymentResponse | null>(null);
  const [rollbackTarget, setRollbackTarget] = useState<DeploymentResponse | null>(null);
  const [rollbackReason, setRollbackReason] = useState('');
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [editForm, setEditForm] = useState<ApplicationUpdate>({});
  const [deployForm, setDeployForm] = useState<DeploymentCreate>({ application_id: '', deployment_type: 'blue_green', environment: 'development' });
  useEffect(() => {
    if (id) loadData();
  }, [id]);
  const loadData = async () => {
    setLoading(true);
    try {
      const appData = await get_application(id!);
      setApp(appData);
      const depData = await list_deployments({ application_id: id, page_size: 50 });
      setDeployments(depData.items);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const formatDuration = (minutes: number | null): string => {
    if (minutes === null) return '-';
    if (minutes < 60) return `${minutes}m`;
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
  };
  const openEdit = () => {
    if (!app) return;
    setEditForm({
      name: app.name, description: app.description ?? undefined, data_size_gb: app.data_size_gb, complexity: app.complexity,
      deployment_strategy: app.deployment_strategy, target_platform: app.target_platform, rto_hours: app.rto_hours,
      rpo_minutes: app.rpo_minutes, status: app.status
    });
    setShowEditModal(true);
  };
  const openDeploy = () => {
    if (!app) return;
    setDeployForm({ application_id: app.id, deployment_type: app.deployment_strategy, environment: 'development' });
    setShowDeployModal(true);
  };
  const openEditDep = (dep: DeploymentResponse) => {
    setEditingDep(dep);
  };
  const openRollback = (dep: DeploymentResponse) => {
    setRollbackTarget(dep);
    setRollbackReason('');
    setShowRollbackModal(true);
  };
  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!app) return;
    try {
      const updated = await update_application(app.id, editForm);
      setApp(updated);
      showToast('Application updated successfully', 'success');
      setShowEditModal(false);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleDeploySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const created = await create_deployment(deployForm);
      setDeployments([created, ...deployments]);
      showToast('Deployment created successfully', 'success');
      setShowDeployModal(false);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleDepEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingDep) return;
    try {
      const updateData: DeploymentUpdate = { notes: editingDep.notes ?? undefined };
      const updated = await update_deployment(editingDep.id, updateData);
      setDeployments(deployments.map(d => d.id === updated.id ? updated : d));
      showToast('Deployment updated', 'success');
      setEditingDep(null);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleRollback = async () => {
    if (!rollbackTarget) return;
    try {
      const updated = await rollback_deployment(rollbackTarget.id, rollbackReason);
      setDeployments(deployments.map(d => d.id === updated.id ? updated : d));
      showToast('Deployment rolled back', 'success');
      setShowRollbackModal(false);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  if (loading) return <div className="loading">Loading application...</div>;
  if (!app) return <div className="empty-state"><p>Application not found</p></div>;
  const columns: Column<DeploymentResponse>[] = [
    { key: 'deployment_number', header: 'Number' },
    { key: 'deployment_type', header: 'Type', render: (v) => String(v).replace('_', ' ') },
    { key: 'environment', header: 'Environment' },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill pill-${getDepStatusColor(v as DeploymentStatus)}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'started_at', header: 'Started', render: (v) => v ? new Date(String(v)).toLocaleString() : '-' },
    { key: 'duration_minutes', header: 'Duration', render: (v) => formatDuration(v as number | null) }
  ];
  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <h1 className="page-title">{app.app_code} - {app.name}</h1>
          <span className={`pill pill-${getAppStatusColor(app.status)}`}>{app.status.replace('_', ' ')}</span>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-secondary" onClick={openEdit}>Edit</button>
          <button className="btn btn-primary" onClick={openDeploy}>Deploy</button>
        </div>
      </div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-item"><span className="detail-label">App Code</span><span className="detail-value">{app.app_code}</span></div>
            <div className="detail-item"><span className="detail-label">Name</span><span className="detail-value">{app.name}</span></div>
            <div className="detail-item"><span className="detail-label">Database</span><span className="detail-value">{app.database_type}</span></div>
            <div className="detail-item"><span className="detail-label">Data Size</span><span className="detail-value">{app.data_size_gb.toFixed(2)} GB</span></div>
            <div className="detail-item"><span className="detail-label">Complexity</span><span className="detail-value">{app.complexity.replace('_', ' ')}</span></div>
            <div className="detail-item"><span className="detail-label">Wave</span><span className="detail-value">{app.wave_name}</span></div>
            <div className="detail-item"><span className="detail-label">Deployment Strategy</span><span className="detail-value">{app.deployment_strategy.replace('_', ' ')}</span></div>
            <div className="detail-item"><span className="detail-label">Target Platform</span><span className="detail-value">{app.target_platform.toUpperCase()}</span></div>
            <div className="detail-item"><span className="detail-label">RTO</span><span className="detail-value">{app.rto_hours} hours</span></div>
            <div className="detail-item"><span className="detail-label">RPO</span><span className="detail-value">{app.rpo_minutes} minutes</span></div>
            {app.description && <div className="detail-item" style={{ gridColumn: '1 / -1' }}><span className="detail-label">Description</span><span className="detail-value">{app.description}</span></div>}
            {app.dependencies.length > 0 && <div className="detail-item" style={{ gridColumn: '1 / -1' }}><span className="detail-label">Dependencies</span><span className="detail-value">{app.dependencies.join(', ')}</span></div>}
          </div>
        </div>
      </div>
      <div className="card">
        <div className="card-header">Deployment History</div>
        <DataTable
          data={deployments}
          columns={columns}
          keyField="id"
          emptyMessage="No deployments yet. Click Deploy to start."
          actions={(row) => (
            <>
              <button className="icon-btn" onClick={() => openEditDep(row)} title="Edit">✏️</button>
              {(row.status === 'success' || row.status === 'failed') && (
                <button className="icon-btn" onClick={() => openRollback(row)} title="Rollback">↩️</button>
              )}
            </>
          )}
        />
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Application</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name</label>
                  <input type="text" className="form-input" value={editForm.name || ''} onChange={e => setEditForm({ ...editForm, name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={editForm.description || ''} onChange={e => setEditForm({ ...editForm, description: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Data Size (GB)</label>
                  <input type="number" className="form-input" value={editForm.data_size_gb || 0} onChange={e => setEditForm({ ...editForm, data_size_gb: Number(e.target.value) })} min={0} step={0.01} />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={editForm.status} onChange={e => setEditForm({ ...editForm, status: e.target.value as ApplicationStatus })}>
                    {APPLICATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Complexity</label>
                  <select className="form-select" value={editForm.complexity} onChange={e => setEditForm({ ...editForm, complexity: e.target.value as Complexity })}>
                    {COMPLEXITY_OPTIONS.map(c => <option key={c} value={c}>{c.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Deployment Strategy</label>
                  <select className="form-select" value={editForm.deployment_strategy} onChange={e => setEditForm({ ...editForm, deployment_strategy: e.target.value as DeploymentType })}>
                    {DEPLOYMENT_TYPE_OPTIONS.map(d => <option key={d} value={d}>{d.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Target Platform</label>
                  <select className="form-select" value={editForm.target_platform} onChange={e => setEditForm({ ...editForm, target_platform: e.target.value as TargetPlatform })}>
                    {TARGET_PLATFORM_OPTIONS.map(p => <option key={p} value={p}>{p.toUpperCase()}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">RTO (hours)</label>
                  <input type="number" className="form-input" value={editForm.rto_hours || 4} onChange={e => setEditForm({ ...editForm, rto_hours: Number(e.target.value) })} min={1} />
                </div>
                <div className="form-group">
                  <label className="form-label">RPO (minutes)</label>
                  <input type="number" className="form-input" value={editForm.rpo_minutes || 15} onChange={e => setEditForm({ ...editForm, rpo_minutes: Number(e.target.value) })} min={1} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Update</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {showDeployModal && (
        <div className="modal-overlay" onClick={() => setShowDeployModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">New Deployment</h2>
              <button className="modal-close" onClick={() => setShowDeployModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleDeploySubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Deployment Type</label>
                  <select className="form-select" value={deployForm.deployment_type} onChange={e => setDeployForm({ ...deployForm, deployment_type: e.target.value as DeploymentType })} required>
                    {DEPLOYMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">Environment</label>
                  <select className="form-select" value={deployForm.environment} onChange={e => setDeployForm({ ...deployForm, environment: e.target.value as Environment })} required>
                    {ENVIRONMENT_OPTIONS.map(env => <option key={env} value={env}>{env}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Version</label>
                  <input type="text" className="form-input" value={deployForm.version || ''} onChange={e => setDeployForm({ ...deployForm, version: e.target.value })} maxLength={50} />
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea className="form-textarea" value={deployForm.notes || ''} onChange={e => setDeployForm({ ...deployForm, notes: e.target.value })} maxLength={500} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowDeployModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Deploy</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {editingDep && (
        <div className="modal-overlay" onClick={() => setEditingDep(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Deployment</h2>
              <button className="modal-close" onClick={() => setEditingDep(null)}>&times;</button>
            </div>
            <form onSubmit={handleDepEditSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea className="form-textarea" value={editingDep.notes || ''} onChange={e => setEditingDep({ ...editingDep, notes: e.target.value })} maxLength={500} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setEditingDep(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Update</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {showRollbackModal && rollbackTarget && (
        <div className="modal-overlay" onClick={() => setShowRollbackModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Rollback Deployment</h2>
              <button className="modal-close" onClick={() => setShowRollbackModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <p style={{ marginBottom: '1rem' }}>Rolling back deployment <strong>{rollbackTarget.deployment_number}</strong></p>
              <div className="form-group">
                <label className="form-label required">Reason for rollback</label>
                <textarea className="form-textarea" value={rollbackReason} onChange={e => setRollbackReason(e.target.value)} maxLength={500} required />
              </div>
            </div>
            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={() => setShowRollbackModal(false)}>Cancel</button>
              <button type="button" className="btn btn-danger" onClick={handleRollback} disabled={!rollbackReason.trim()}>Rollback</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}
function getAppStatusColor(status: ApplicationStatus): string {
  switch (status) {
    case 'pending': return 'gray';
    case 'migrating': return 'blue';
    case 'validating': return 'yellow';
    case 'completed': return 'green';
    case 'failed': return 'red';
    case 'rolled_back': return 'orange';
    default: return 'gray';
  }
}
function getDepStatusColor(status: DeploymentStatus): string {
  switch (status) {
    case 'pending': return 'gray';
    case 'running': return 'blue';
    case 'success': return 'green';
    case 'failed': return 'red';
    case 'rolled_back': return 'orange';
    default: return 'gray';
  }
}