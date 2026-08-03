import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_module, update_module, list_deployments, list_quality_metrics, create_deployment, update_deployment, delete_deployment, rollback_deployment, create_quality_metric, delete_quality_metric } from '../api-client';
import type { ModuleResponse, ModuleUpdate, DeploymentResponse, DeploymentCreate, DeploymentUpdate, QualityMetricResponse, QualityMetricCreate, ModuleStatus, DeploymentStatus, Environment, RollbackRequest } from '../types';
import { MODULE_STATUS_OPTIONS, DEPLOYMENT_STATUS_OPTIONS, ENVIRONMENT_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
const statusPillClass: Record<ModuleStatus, string> = { pending: 'pill-gray', in_progress: 'pill-blue', testing: 'pill-yellow', deployed: 'pill-purple', stable: 'pill-green' };
const depStatusPillClass: Record<DeploymentStatus, string> = { pending: 'pill-gray', rolling_out: 'pill-blue', validating: 'pill-yellow', completed: 'pill-green', rolled_back: 'pill-orange', failed: 'pill-red' };
const envPillClass: Record<Environment, string> = { staging: 'pill-blue', production: 'pill-green' };
export default function ModuleDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [mod, setMod] = useState<ModuleResponse | null>(null);
  const [deployments, setDeployments] = useState<DeploymentResponse[]>([]);
  const [metrics, setMetrics] = useState<QualityMetricResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeployModal, setShowDeployModal] = useState(false);
  const [showMetricModal, setShowMetricModal] = useState(false);
  const [showEditDeployModal, setShowEditDeployModal] = useState(false);
  const [showRollbackModal, setShowRollbackModal] = useState(false);
  const [selectedDep, setSelectedDep] = useState<DeploymentResponse | null>(null);
  const [editForm, setEditForm] = useState<ModuleUpdate>({});
  const [deployForm, setDeployForm] = useState<DeploymentCreate>({ module_id: '', environment: 'staging', version: '', rollout_percentage: 5, notes: '' });
  const [metricForm, setMetricForm] = useState<QualityMetricCreate>({ module_id: '', test_coverage: 0, bundle_size_kb: 0, lcp_seconds: 0 });
  const [editDepForm, setEditDepForm] = useState<DeploymentUpdate>({});
  const [rollbackReason, setRollbackReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const showToast = (msg: string, type: 'success' | 'error') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [modData, depData, metData] = await Promise.all([
        get_module(id),
        list_deployments({ module_id: id }),
        list_quality_metrics({ module_id: id }),
      ]);
      setMod(modData);
      setDeployments(depData.items);
      setMetrics(metData.items);
      setDeployForm((prev) => ({ ...prev, module_id: id }));
      setMetricForm((prev) => ({ ...prev, module_id: id }));
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData();
  }, [id]);
  const handleEditModule = async () => {
    if (!mod) return;
    setSubmitting(true);
    try {
      const updated = await update_module(mod.id, editForm);
      setMod(updated);
      setShowEditModal(false);
      showToast('Module updated', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const handleCreateDeploy = async () => {
    setSubmitting(true);
    try {
      const created = await create_deployment(deployForm);
      setDeployments((prev) => [...prev, created]);
      setShowDeployModal(false);
      setDeployForm({ module_id: id!, environment: 'staging', version: '', rollout_percentage: 5, notes: '' });
      showToast('Deployment created', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const handleEditDeploy = async () => {
    if (!selectedDep) return;
    setSubmitting(true);
    try {
      const updated = await update_deployment(selectedDep.id, editDepForm);
      setDeployments((prev) => prev.map((d) => (d.id === updated.id ? updated : d)));
      setShowEditDeployModal(false);
      showToast('Deployment updated', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const handleRollback = async () => {
    if (!selectedDep) return;
    setSubmitting(true);
    try {
      const data: RollbackRequest = { reason: rollbackReason };
      const updated = await rollback_deployment(selectedDep.id, data);
      setDeployments((prev) => prev.map((d) => (d.id === updated.id ? updated : d)));
      setShowRollbackModal(false);
      setRollbackReason('');
      showToast('Deployment rolled back', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const handleDeleteDeploy = async (dep: DeploymentResponse) => {
    if (!window.confirm(`Delete deployment "${dep.version}"?`)) return;
    try {
      await delete_deployment(dep.id);
      setDeployments((prev) => prev.filter((d) => d.id !== dep.id));
      showToast('Deployment deleted', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleCreateMetric = async () => {
    setSubmitting(true);
    try {
      const created = await create_quality_metric(metricForm);
      setMetrics((prev) => [...prev, created]);
      setShowMetricModal(false);
      setMetricForm({ module_id: id!, test_coverage: 0, bundle_size_kb: 0, lcp_seconds: 0 });
      showToast('Metric recorded', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const handleDeleteMetric = async (met: QualityMetricResponse) => {
    if (!window.confirm('Delete this metric?')) return;
    try {
      await delete_quality_metric(met.id);
      setMetrics((prev) => prev.filter((m) => m.id !== met.id));
      showToast('Metric deleted', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const openEditModuleModal = () => {
    if (!mod) return;
    setEditForm({ name: mod.name, description: mod.description, status: mod.status, target_bundle_size_kb: mod.target_bundle_size_kb, target_lcp_seconds: mod.target_lcp_seconds, target_test_coverage: mod.target_test_coverage });
    setShowEditModal(true);
  };
  const openEditDepModal = (dep: DeploymentResponse) => {
    setSelectedDep(dep);
    setEditDepForm({ status: dep.status, rollout_percentage: dep.rollout_percentage, notes: dep.notes ?? '', error_rate: dep.error_rate ?? undefined });
    setShowEditDeployModal(true);
  };
  const openRollbackModal = (dep: DeploymentResponse) => {
    setSelectedDep(dep);
    setRollbackReason('');
    setShowRollbackModal(true);
  };
  const depColumns: Column<DeploymentResponse>[] = [
    { key: 'version', header: 'Version' },
    { key: 'environment', header: 'Env', render: (v) => <span className={`pill ${envPillClass[v as Environment]}`}>{v as string}</span> },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill ${depStatusPillClass[v as DeploymentStatus]}`}>{v as string}</span> },
    { key: 'rollout_percentage', header: 'Rollout', render: (v) => `${v}%` },
    { key: 'deployed_at', header: 'Deployed', render: (v) => new Date(v as string).toLocaleDateString() },
  ];
  const metColumns: Column<QualityMetricResponse>[] = [
    { key: 'test_coverage', header: 'Coverage', render: (v) => `${v}%` },
    { key: 'bundle_size_kb', header: 'Bundle', render: (v) => `${v} KB` },
    { key: 'lcp_seconds', header: 'LCP', render: (v) => `${v}s` },
    { key: 'lighthouse_score', header: 'Lighthouse', render: (v) => v !== null ? String(v) : '-' },
    { key: 'passes_threshold', header: 'Status', render: (v) => <span className={`pill ${v ? 'pill-green' : 'pill-red'}`}>{v ? 'Pass' : 'Fail'}</span> },
    { key: 'recorded_at', header: 'Recorded', render: (v) => new Date(v as string).toLocaleDateString() },
  ];
  if (loading) {
    return <div className="loading"><div className="spinner"></div><span>Loading...</span></div>;
  }
  if (!mod) {
    return <div className="empty-state"><div className="empty-state-text">Module not found</div><button className="btn btn-primary" onClick={() => navigate('/modules')}>Back to Modules</button></div>;
  }
  return (
    <div>
      <div className="detail-header">
        <div>
          <div className="detail-title">{mod.name}</div>
          <div className="detail-meta">
            <span className="wave-badge">{mod.wave}</span>
            <span className={`pill ${statusPillClass[mod.status]}`}>{mod.status.replace('_', ' ')}</span>
          </div>
        </div>
        <div>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-primary" onClick={openEditModuleModal} style={{ marginLeft: '0.5rem' }}>Edit Module</button>
        </div>
      </div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="card-header">Module Details</div>
        <div className="card-body">
          <p style={{ marginBottom: '1rem' }}>{mod.description}</p>
          <div className="detail-grid">
            <div className="detail-item"><div className="detail-label">Target Bundle</div><div className="detail-value">{mod.target_bundle_size_kb} KB</div></div>
            <div className="detail-item"><div className="detail-label">Target LCP</div><div className="detail-value">{mod.target_lcp_seconds}s</div></div>
            <div className="detail-item"><div className="detail-label">Target Coverage</div><div className="detail-value">{mod.target_test_coverage}%</div></div>
            <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{new Date(mod.created_at).toLocaleDateString()}</div></div>
          </div>
        </div>
      </div>
      <div className="section-title">Deployments<button className="btn btn-primary" onClick={() => setShowDeployModal(true)}>+ Add Deployment</button></div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <DataTable
          data={deployments}
          columns={depColumns}
          emptyMessage="No deployments found"
          actions={(row) => (
            <>
              <button className="btn btn-icon" onClick={() => openEditDepModal(row)} title="Edit">✏️</button>
              <button className="btn btn-icon" onClick={() => openRollbackModal(row)} title="Rollback">⏪</button>
              <button className="btn btn-icon" onClick={() => handleDeleteDeploy(row)} title="Delete">🗑️</button>
            </>
          )}
        />
      </div>
      <div className="section-title">Quality Metrics<button className="btn btn-primary" onClick={() => setShowMetricModal(true)}>+ Add Metric</button></div>
      <div className="card">
        <DataTable
          data={metrics}
          columns={metColumns}
          emptyMessage="No metrics recorded"
          actions={(row) => (<button className="btn btn-icon" onClick={() => handleDeleteMetric(row)} title="Delete">🗑️</button>)}
        />
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">Edit Module<button className="btn btn-icon" onClick={() => setShowEditModal(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Name</label><input className="form-input" value={editForm.name ?? ''} onChange={(e) => setEditForm((p) => ({ ...p, name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label required">Description</label><textarea className="form-textarea" value={editForm.description ?? ''} onChange={(e) => setEditForm((p) => ({ ...p, description: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label required">Status</label><select className="form-select" value={editForm.status ?? ''} onChange={(e) => setEditForm((p) => ({ ...p, status: e.target.value as ModuleStatus }))}>{MODULE_STATUS_OPTIONS.map((s) => (<option key={s} value={s}>{s.replace('_', ' ')}</option>))}</select></div>
              <div className="form-group"><label className="form-label">Target Bundle (KB)</label><input className="form-input" type="number" value={editForm.target_bundle_size_kb ?? 0} onChange={(e) => setEditForm((p) => ({ ...p, target_bundle_size_kb: Number(e.target.value) }))} /></div>
              <div className="form-group"><label className="form-label">Target LCP (s)</label><input className="form-input" type="number" step="0.1" value={editForm.target_lcp_seconds ?? 0} onChange={(e) => setEditForm((p) => ({ ...p, target_lcp_seconds: Number(e.target.value) }))} /></div>
              <div className="form-group"><label className="form-label">Target Coverage (%)</label><input className="form-input" type="number" min="0" max="100" value={editForm.target_test_coverage ?? 0} onChange={(e) => setEditForm((p) => ({ ...p, target_test_coverage: Number(e.target.value) }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleEditModule} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {showDeployModal && (
        <div className="modal-overlay" onClick={() => setShowDeployModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">New Deployment<button className="btn btn-icon" onClick={() => setShowDeployModal(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Environment</label><select className="form-select" value={deployForm.environment} onChange={(e) => setDeployForm((p) => ({ ...p, environment: e.target.value as Environment }))}>{ENVIRONMENT_OPTIONS.map((env) => (<option key={env} value={env}>{env}</option>))}</select></div>
              <div className="form-group"><label className="form-label required">Version</label><input className="form-input" value={deployForm.version} onChange={(e) => setDeployForm((p) => ({ ...p, version: e.target.value }))} placeholder="e.g., v1.2.3" /></div>
              <div className="form-group"><label className="form-label">Rollout %</label><input className="form-input" type="number" min="0" max="100" value={deployForm.rollout_percentage ?? 5} onChange={(e) => setDeployForm((p) => ({ ...p, rollout_percentage: Number(e.target.value) }))} /></div>
              <div className="form-group"><label className="form-label">Notes</label><textarea className="form-textarea" value={deployForm.notes ?? ''} onChange={(e) => setDeployForm((p) => ({ ...p, notes: e.target.value }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowDeployModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleCreateDeploy} disabled={submitting || !deployForm.version}>{submitting ? 'Creating...' : 'Create'}</button></div>
          </div>
        </div>
      )}
      {showEditDeployModal && selectedDep && (
        <div className="modal-overlay" onClick={() => setShowEditDeployModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">Edit Deployment<button className="btn btn-icon" onClick={() => setShowEditDeployModal(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Status</label><select className="form-select" value={editDepForm.status ?? ''} onChange={(e) => setEditDepForm((p) => ({ ...p, status: e.target.value as DeploymentStatus }))}>{DEPLOYMENT_STATUS_OPTIONS.map((s) => (<option key={s} value={s}>{s.replace('_', ' ')}</option>))}</select></div>
              <div className="form-group"><label className="form-label">Rollout %</label><input className="form-input" type="number" min="0" max="100" value={editDepForm.rollout_percentage ?? 0} onChange={(e) => setEditDepForm((p) => ({ ...p, rollout_percentage: Number(e.target.value) }))} /></div>
              <div className="form-group"><label className="form-label">Error Rate (%)</label><input className="form-input" type="number" min="0" max="100" step="0.1" value={editDepForm.error_rate ?? ''} onChange={(e) => setEditDepForm((p) => ({ ...p, error_rate: e.target.value ? Number(e.target.value) : undefined }))} /></div>
              <div className="form-group"><label className="form-label">Notes</label><textarea className="form-textarea" value={editDepForm.notes ?? ''} onChange={(e) => setEditDepForm((p) => ({ ...p, notes: e.target.value }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowEditDeployModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleEditDeploy} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {showRollbackModal && selectedDep && (
        <div className="modal-overlay" onClick={() => setShowRollbackModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">Rollback Deployment<button className="btn btn-icon" onClick={() => setShowRollbackModal(false)}>✕</button></div>
            <div className="modal-body">
              <p>Rolling back <strong>{selectedDep.version}</strong></p>
              <div className="form-group"><label className="form-label required">Reason</label><textarea className="form-textarea" value={rollbackReason} onChange={(e) => setRollbackReason(e.target.value)} placeholder="Enter rollback reason..." /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowRollbackModal(false)}>Cancel</button><button className="btn btn-danger" onClick={handleRollback} disabled={submitting || !rollbackReason}>{submitting ? 'Rolling back...' : 'Rollback'}</button></div>
          </div>
        </div>
      )}
      {showMetricModal && (
        <div className="modal-overlay" onClick={() => setShowMetricModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">Record Metric<button className="btn btn-icon" onClick={() => setShowMetricModal(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Deployment (optional)</label><select className="form-select" value={metricForm.deployment_id ?? ''} onChange={(e) => setMetricForm((p) => ({ ...p, deployment_id: e.target.value || null }))}><option value="">None</option>{deployments.map((d) => (<option key={d.id} value={d.id}>{d.version} ({d.environment})</option>))}</select></div>
              <div className="form-group"><label className="form-label required">Test Coverage (%)</label><input className="form-input" type="number" min="0" max="100" value={metricForm.test_coverage} onChange={(e) => setMetricForm((p) => ({ ...p, test_coverage: Number(e.target.value) }))} /></div>
              <div className="form-group"><label className="form-label required">Bundle Size (KB)</label><input className="form-input" type="number" min="1" value={metricForm.bundle_size_kb} onChange={(e) => setMetricForm((p) => ({ ...p, bundle_size_kb: Number(e.target.value) }))} /></div>
              <div className="form-group"><label className="form-label required">LCP (seconds)</label><input className="form-input" type="number" min="0" step="0.1" value={metricForm.lcp_seconds} onChange={(e) => setMetricForm((p) => ({ ...p, lcp_seconds: Number(e.target.value) }))} /></div>
              <div className="form-group"><label className="form-label">FID (ms)</label><input className="form-input" type="number" min="0" value={metricForm.fid_ms ?? ''} onChange={(e) => setMetricForm((p) => ({ ...p, fid_ms: e.target.value ? Number(e.target.value) : null }))} /></div>
              <div className="form-group"><label className="form-label">CLS Score</label><input className="form-input" type="number" min="0" step="0.01" value={metricForm.cls_score ?? ''} onChange={(e) => setMetricForm((p) => ({ ...p, cls_score: e.target.value ? Number(e.target.value) : null }))} /></div>
              <div className="form-group"><label className="form-label">Lighthouse Score</label><input className="form-input" type="number" min="0" max="100" value={metricForm.lighthouse_score ?? ''} onChange={(e) => setMetricForm((p) => ({ ...p, lighthouse_score: e.target.value ? Number(e.target.value) : null }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowMetricModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleCreateMetric} disabled={submitting || !metricForm.test_coverage || !metricForm.bundle_size_kb}>{submitting ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}