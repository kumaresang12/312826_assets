import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_deployments, list_modules, create_deployment, update_deployment, delete_deployment, rollback_deployment } from '../api-client';
import type { DeploymentResponse, DeploymentCreate, DeploymentUpdate, DeploymentListParams, DeploymentStatus, ModuleResponse, RollbackRequest, Environment } from '../types';
import { DEPLOYMENT_STATUS_OPTIONS, ENVIRONMENT_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
const statusPillClass: Record<DeploymentStatus, string> = {
  pending: 'pill-gray',
  rolling_out: 'pill-blue',
  validating: 'pill-yellow',
  completed: 'pill-green',
  rolled_back: 'pill-orange',
  failed: 'pill-red',
};
const envPillClass: Record<Environment, string> = {
  staging: 'pill-blue',
  production: 'pill-green',
};
export default function DeploymentsPage() {
  const [searchParams] = useSearchParams();
  const [deployments, setDeployments] = useState<DeploymentResponse[]>([]);
  const [modules, setModules] = useState<ModuleResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<DeploymentListParams>(() => {
    const status = searchParams.get('status') as DeploymentStatus | null;
    return status ? { status } : {};
  });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showRollbackModal, setShowRollbackModal] = useState(false);
  const [selectedDeployment, setSelectedDeployment] = useState<DeploymentResponse | null>(null);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [createForm, setCreateForm] = useState<DeploymentCreate>({ module_id: '', environment: 'staging', version: '', rollout_percentage: 5, notes: '' });
  const [editForm, setEditForm] = useState<DeploymentUpdate>({});
  const [rollbackReason, setRollbackReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const loadData = async () => {
    setLoading(true);
    try {
      const [depRes, modRes] = await Promise.all([list_deployments(filters), list_modules({})]);
      setDeployments(depRes.items);
      setModules(modRes.items);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData();
  }, [filters]);
  const showToast = (msg: string, type: 'success' | 'error') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };
  const handleCreate = async () => {
    setSubmitting(true);
    try {
      const created = await create_deployment(createForm);
      setDeployments((prev) => [...prev, created]);
      setShowCreateModal(false);
      setCreateForm({ module_id: '', environment: 'staging', version: '', rollout_percentage: 5, notes: '' });
      showToast('Deployment created', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const handleEdit = async () => {
    if (!selectedDeployment) return;
    setSubmitting(true);
    try {
      const updated = await update_deployment(selectedDeployment.id, editForm);
      setDeployments((prev) => prev.map((d) => (d.id === updated.id ? updated : d)));
      setShowEditModal(false);
      showToast('Deployment updated', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const handleRollback = async () => {
    if (!selectedDeployment) return;
    setSubmitting(true);
    try {
      const data: RollbackRequest = { reason: rollbackReason };
      const updated = await rollback_deployment(selectedDeployment.id, data);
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
  const handleDelete = async (dep: DeploymentResponse) => {
    if (!window.confirm(`Delete deployment "${dep.version}"?`)) return;
    try {
      await delete_deployment(dep.id);
      setDeployments((prev) => prev.filter((d) => d.id !== dep.id));
      showToast('Deployment deleted', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const openEditModal = (dep: DeploymentResponse) => {
    setSelectedDeployment(dep);
    setEditForm({ status: dep.status, rollout_percentage: dep.rollout_percentage, notes: dep.notes ?? '', error_rate: dep.error_rate ?? undefined });
    setShowEditModal(true);
  };
  const openRollbackModal = (dep: DeploymentResponse) => {
    setSelectedDeployment(dep);
    setRollbackReason('');
    setShowRollbackModal(true);
  };
  const columns: Column<DeploymentResponse>[] = [
    { key: 'module_name', header: 'Module' },
    { key: 'version', header: 'Version' },
    { key: 'environment', header: 'Environment', render: (v) => <span className={`pill ${envPillClass[v as Environment]}`}>{v as string}</span> },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill ${statusPillClass[v as DeploymentStatus]}`}>{v as string}</span> },
    { key: 'rollout_percentage', header: 'Rollout', render: (v) => `${v}%` },
    { key: 'error_rate', header: 'Error Rate', render: (v) => v !== null ? `${v}%` : '-' },
    { key: 'deployed_at', header: 'Deployed', render: (v) => new Date(v as string).toLocaleString() },
    { key: 'completed_at', header: 'Completed', render: (v) => v ? new Date(v as string).toLocaleString() : '-' },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Deployments</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ New Deployment</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Module</label>
          <select className="select" value={filters.module_id ?? ''} onChange={(e) => setFilters((prev) => ({ ...prev, module_id: e.target.value || undefined }))}>
            <option value="">All Modules</option>
            {modules.map((m) => (<option key={m.id} value={m.id}>{m.name}</option>))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Environment</label>
          <select className="select" value={filters.environment ?? ''} onChange={(e) => setFilters((prev) => ({ ...prev, environment: (e.target.value || undefined) as Environment | undefined }))}>
            <option value="">All</option>
            {ENVIRONMENT_OPTIONS.map((env) => (<option key={env} value={env}>{env}</option>))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="select" value={filters.status ?? ''} onChange={(e) => setFilters((prev) => ({ ...prev, status: (e.target.value || undefined) as DeploymentStatus | undefined }))}>
            <option value="">All</option>
            {DEPLOYMENT_STATUS_OPTIONS.map((s) => (<option key={s} value={s}>{s.replace('_', ' ')}</option>))}
          </select>
        </div>
      </div>
      <div className="card">
        <DataTable
          data={deployments}
          columns={columns}
          loading={loading}
          emptyMessage="No deployments found"
          actions={(row) => (
            <>
              <button className="btn btn-icon" onClick={() => openEditModal(row)} title="Edit">✏️</button>
              <button className="btn btn-icon" onClick={() => openRollbackModal(row)} title="Rollback">⏪</button>
              <button className="btn btn-icon" onClick={() => handleDelete(row)} title="Delete">🗑️</button>
            </>
          )}
        />
      </div>
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">New Deployment<button className="btn btn-icon" onClick={() => setShowCreateModal(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Module</label>
                <select className="form-select" value={createForm.module_id} onChange={(e) => setCreateForm((prev) => ({ ...prev, module_id: e.target.value }))}>
                  <option value="">Select module</option>
                  {modules.map((m) => (<option key={m.id} value={m.id}>{m.name}</option>))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Environment</label>
                <select className="form-select" value={createForm.environment} onChange={(e) => setCreateForm((prev) => ({ ...prev, environment: e.target.value as Environment }))}>
                  {ENVIRONMENT_OPTIONS.map((env) => (<option key={env} value={env}>{env}</option>))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Version</label>
                <input className="form-input" value={createForm.version} onChange={(e) => setCreateForm((prev) => ({ ...prev, version: e.target.value }))} placeholder="e.g., v1.2.3" />
              </div>
              <div className="form-group">
                <label className="form-label">Rollout Percentage</label>
                <input className="form-input" type="number" min="0" max="100" value={createForm.rollout_percentage ?? 5} onChange={(e) => setCreateForm((prev) => ({ ...prev, rollout_percentage: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={createForm.notes ?? ''} onChange={(e) => setCreateForm((prev) => ({ ...prev, notes: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={submitting || !createForm.module_id || !createForm.version}>{submitting ? 'Creating...' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {showEditModal && selectedDeployment && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">Edit Deployment<button className="btn btn-icon" onClick={() => setShowEditModal(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Status</label>
                <select className="form-select" value={editForm.status ?? ''} onChange={(e) => setEditForm((prev) => ({ ...prev, status: e.target.value as DeploymentStatus }))}>
                  {DEPLOYMENT_STATUS_OPTIONS.map((s) => (<option key={s} value={s}>{s.replace('_', ' ')}</option>))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Rollout Percentage</label>
                <input className="form-input" type="number" min="0" max="100" value={editForm.rollout_percentage ?? 0} onChange={(e) => setEditForm((prev) => ({ ...prev, rollout_percentage: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Error Rate (%)</label>
                <input className="form-input" type="number" min="0" max="100" step="0.1" value={editForm.error_rate ?? ''} onChange={(e) => setEditForm((prev) => ({ ...prev, error_rate: e.target.value ? Number(e.target.value) : undefined }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={editForm.notes ?? ''} onChange={(e) => setEditForm((prev) => ({ ...prev, notes: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {showRollbackModal && selectedDeployment && (
        <div className="modal-overlay" onClick={() => setShowRollbackModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">Rollback Deployment<button className="btn btn-icon" onClick={() => setShowRollbackModal(false)}>✕</button></div>
            <div className="modal-body">
              <p>Rolling back deployment <strong>{selectedDeployment.version}</strong> for <strong>{selectedDeployment.module_name}</strong></p>
              <div className="form-group">
                <label className="form-label required">Reason</label>
                <textarea className="form-textarea" value={rollbackReason} onChange={(e) => setRollbackReason(e.target.value)} placeholder="Enter rollback reason..." />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowRollbackModal(false)}>Cancel</button>
              <button className="btn btn-danger" onClick={handleRollback} disabled={submitting || !rollbackReason}>{submitting ? 'Rolling back...' : 'Rollback'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}