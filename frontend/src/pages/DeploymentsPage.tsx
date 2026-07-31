import { useState, useEffect } from 'react';
import { list_deployments, list_modules, create_deployment, update_deployment, delete_deployment, rollback_deployment } from '../api-client';
import type { DeploymentResponse, DeploymentCreate, DeploymentUpdate, DeploymentListParams, ModuleResponse, RollbackRequest } from '../types';
import { DEPLOYMENT_STATUS_OPTIONS, ENVIRONMENT_OPTIONS, ROLLOUT_PERCENTAGE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

const statusColors: Record<string, string> = { scheduled: 'pill-gray', in_progress: 'pill-blue', validating: 'pill-yellow', completed: 'pill-green', rolled_back: 'pill-red', failed: 'pill-red' };
const envColors: Record<string, string> = { staging: 'pill-yellow', production: 'pill-green' };

export default function DeploymentsPage() {
  const [deployments, setDeployments] = useState<DeploymentResponse[]>([]);
  const [modules, setModules] = useState<ModuleResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<DeploymentListParams>({ module_id: undefined, status: undefined, environment: undefined, sort_by: 'scheduled_at', order: 'desc', page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [editingDeployment, setEditingDeployment] = useState<DeploymentResponse | null>(null);
  const [rollbackDeployment, setRollbackDeployment] = useState<DeploymentResponse | null>(null);
  const [form, setForm] = useState<DeploymentCreate>({ module_id: '', environment: 'staging', scheduled_at: '', rollout_percentage: 5 });
  const [editForm, setEditForm] = useState<DeploymentUpdate>({});
  const [rollbackReason, setRollbackReason] = useState('');

  const loadData = async (params: DeploymentListParams) => {
    setLoading(true);
    try {
      const [deploymentsRes, modulesRes] = await Promise.all([list_deployments(params), list_modules({ page_size: 100 })]);
      setDeployments(deploymentsRes.items);
      setTotal(deploymentsRes.total);
      setModules(modulesRes.items);
    } catch (e) { setError((e as Error).message); } finally { setLoading(false); }
  };

  useEffect(() => { loadData(filters); }, [filters]);

  const handleSort = (key: keyof DeploymentResponse) => {
    const sortMap: Record<string, DeploymentListParams['sort_by']> = { scheduled_at: 'scheduled_at', rollout_percentage: 'rollout_percentage' };
    if (sortMap[key as string]) {
      setFilters(f => ({ ...f, sort_by: sortMap[key as string], order: f.sort_by === sortMap[key as string] && f.order === 'asc' ? 'desc' : 'asc' }));
    }
  };

  const handleCreate = async () => {
    try {
      await create_deployment(form);
      setShowModal(false);
      setForm({ module_id: '', environment: 'staging', scheduled_at: '', rollout_percentage: 5 });
      loadData(filters);
      setToast('Deployment scheduled');
    } catch (e) { setToast((e as Error).message); }
  };

  const handleUpdate = async () => {
    if (!editingDeployment) return;
    try {
      await update_deployment(editingDeployment.id, editForm);
      setEditingDeployment(null);
      loadData(filters);
      setToast('Deployment updated');
    } catch (e) { setToast((e as Error).message); }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Cancel this deployment?')) return;
    try {
      await delete_deployment(id);
      loadData(filters);
      setToast('Deployment cancelled');
    } catch (e) { setToast((e as Error).message); }
  };

  const handleRollback = async () => {
    if (!rollbackDeployment) return;
    try {
      await rollback_deployment(rollbackDeployment.id, { reason: rollbackReason } as RollbackRequest);
      setRollbackDeployment(null);
      setRollbackReason('');
      loadData(filters);
      setToast('Rollback initiated');
    } catch (e) { setToast((e as Error).message); }
  };

  const openEdit = (dep: DeploymentResponse) => {
    setEditingDeployment(dep);
    setEditForm({
      environment: dep.environment,
      status: dep.status,
      scheduled_at: dep.scheduled_at,
      rollout_percentage: dep.rollout_percentage as DeploymentUpdate['rollout_percentage'],
      release_notes: dep.release_notes ?? undefined,
      health_check_url: dep.health_check_url ?? undefined,
      lighthouse_score: dep.lighthouse_score,
      validation_passed: dep.validation_passed,
    });
  };

  const canRollback = (status: string) => ['in_progress', 'validating', 'completed'].includes(status);
  const canDelete = (status: string) => status === 'scheduled';

  const columns: Column<DeploymentResponse>[] = [
    { key: 'deployment_number', header: 'Number' },
    { key: 'module_name', header: 'Module' },
    { key: 'environment', header: 'Environment', render: v => <span className={`pill ${envColors[v as string]}`}>{String(v)}</span> },
    { key: 'status', header: 'Status', render: v => <span className={`pill ${statusColors[v as string]}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'scheduled_at', header: 'Scheduled', sortable: true, render: v => new Date(String(v)).toLocaleString() },
    { key: 'rollout_percentage', header: 'Rollout %', sortable: true, render: v => `${v}%` },
    { key: 'lighthouse_score', header: 'Lighthouse', render: v => {
      if (v === null) return '—';
      const n = Number(v);
      const color = n < 70 ? 'pill-red' : n < 90 ? 'pill-yellow' : 'pill-green';
      return <span className={`pill ${color}`}>{n}</span>;
    }},
    { key: 'validation_passed', header: 'Validated', render: v => v === null ? '—' : v ? '✓' : '✗' },
  ];

  const totalPages = Math.ceil(total / (filters.page_size || 20));

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Deployments</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Schedule Deployment</button>
      </div>
      <div className="filters">
        <select className="filter-input" value={filters.module_id || ''} onChange={e => setFilters(f => ({ ...f, module_id: e.target.value || undefined, page: 1 }))}>
          <option value="">All Modules</option>
          {modules.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
        </select>
        <select className="filter-input" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as DeploymentListParams['status'] || undefined, page: 1 }))}>
          <option value="">All Statuses</option>
          {DEPLOYMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-input" value={filters.environment || ''} onChange={e => setFilters(f => ({ ...f, environment: e.target.value as DeploymentListParams['environment'] || undefined, page: 1 }))}>
          <option value="">All Environments</option>
          {ENVIRONMENT_OPTIONS.map(e => <option key={e} value={e}>{e}</option>)}
        </select>
      </div>
      <div className="card">
        {loading ? <div className="loading"><div className="spinner"></div></div> : error ? <div className="empty-state"><p>{error}</p></div> : deployments.length === 0 ? (
          <div className="empty-state"><div className="empty-state-icon">🚀</div><div className="empty-state-title">No deployments found</div><button className="btn btn-primary" onClick={() => setShowModal(true)}>Schedule Deployment</button></div>
        ) : (
          <>
            <DataTable data={deployments} columns={columns} onSort={handleSort} sortKey={filters.sort_by as keyof DeploymentResponse} sortOrder={filters.order} actions={row => (
              <>
                <button className="btn-icon" onClick={() => openEdit(row)}>✏️</button>
                <button className="btn-icon" disabled={!canDelete(row.status)} onClick={() => handleDelete(row.id)} style={{ opacity: canDelete(row.status) ? 1 : 0.3 }}>🗑️</button>
                <button className="btn-icon" disabled={!canRollback(row.status)} onClick={() => setRollbackDeployment(row)} style={{ opacity: canRollback(row.status) ? 1 : 0.3 }}>↩️</button>
              </>
            )} />
            <div className="pagination">
              <button className="pagination-btn" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>←</button>
              <span className="pagination-info">Page {filters.page} of {totalPages}</span>
              <button className="pagination-btn" disabled={filters.page === totalPages} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>→</button>
            </div>
          </>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">Schedule Deployment</span><button className="btn-icon" onClick={() => setShowModal(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Module</label><select className="form-input" value={form.module_id} onChange={e => setForm(f => ({ ...f, module_id: e.target.value }))}><option value="">Select module</option>{modules.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}</select></div>
              <div className="form-group"><label className="form-label required">Environment</label><select className="form-input" value={form.environment} onChange={e => setForm(f => ({ ...f, environment: e.target.value as DeploymentCreate['environment'] }))}>{ENVIRONMENT_OPTIONS.map(e => <option key={e} value={e}>{e}</option>)}</select></div>
              <div className="form-group"><label className="form-label required">Scheduled At</label><input type="datetime-local" className="form-input" value={form.scheduled_at.slice(0, 16)} onChange={e => setForm(f => ({ ...f, scheduled_at: e.target.value + ':00Z' }))} /></div>
              <div className="form-group"><label className="form-label required">Rollout %</label><select className="form-input" value={form.rollout_percentage} onChange={e => setForm(f => ({ ...f, rollout_percentage: Number(e.target.value) as DeploymentCreate['rollout_percentage'] }))}>{ROLLOUT_PERCENTAGE_OPTIONS.map(p => <option key={p} value={p}>{p}%</option>)}</select></div>
              <div className="form-group"><label className="form-label">Release Notes</label><textarea className="form-input" value={form.release_notes || ''} onChange={e => setForm(f => ({ ...f, release_notes: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Health Check URL</label><input className="form-input" value={form.health_check_url || ''} onChange={e => setForm(f => ({ ...f, health_check_url: e.target.value }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleCreate}>Schedule</button></div>
          </div>
        </div>
      )}
      {editingDeployment && (
        <div className="modal-overlay" onClick={() => setEditingDeployment(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">Edit Deployment</span><button className="btn-icon" onClick={() => setEditingDeployment(null)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Environment</label><select className="form-input" value={editForm.environment || ''} onChange={e => setEditForm(f => ({ ...f, environment: e.target.value as DeploymentUpdate['environment'] }))}>{ENVIRONMENT_OPTIONS.map(e => <option key={e} value={e}>{e}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Status</label><select className="form-input" value={editForm.status || ''} onChange={e => setEditForm(f => ({ ...f, status: e.target.value as DeploymentUpdate['status'] }))}>{DEPLOYMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Scheduled At</label><input type="datetime-local" className="form-input" value={editForm.scheduled_at ? editForm.scheduled_at.slice(0, 16) : ''} onChange={e => setEditForm(f => ({ ...f, scheduled_at: e.target.value + ':00Z' }))} /></div>
              <div className="form-group"><label className="form-label">Rollout %</label><select className="form-input" value={editForm.rollout_percentage || 5} onChange={e => setEditForm(f => ({ ...f, rollout_percentage: Number(e.target.value) as DeploymentUpdate['rollout_percentage'] }))}>{ROLLOUT_PERCENTAGE_OPTIONS.map(p => <option key={p} value={p}>{p}%</option>)}</select></div>
              <div className="form-group"><label className="form-label">Release Notes</label><textarea className="form-input" value={editForm.release_notes || ''} onChange={e => setEditForm(f => ({ ...f, release_notes: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Health Check URL</label><input className="form-input" value={editForm.health_check_url || ''} onChange={e => setEditForm(f => ({ ...f, health_check_url: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Lighthouse Score (0-100)</label><input type="number" className="form-input" min={0} max={100} value={editForm.lighthouse_score ?? ''} onChange={e => setEditForm(f => ({ ...f, lighthouse_score: e.target.value ? Number(e.target.value) : null }))} /></div>
              <div className="form-group"><label className="form-label">Validation Passed</label><select className="form-input" value={editForm.validation_passed === null ? '' : String(editForm.validation_passed)} onChange={e => setEditForm(f => ({ ...f, validation_passed: e.target.value === '' ? null : e.target.value === 'true' }))}><option value="">Not set</option><option value="true">Yes</option><option value="false">No</option></select></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setEditingDeployment(null)}>Cancel</button><button className="btn btn-primary" onClick={handleUpdate}>Save</button></div>
          </div>
        </div>
      )}
      {rollbackDeployment && (
        <div className="modal-overlay" onClick={() => setRollbackDeployment(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">Rollback Deployment</span><button className="btn-icon" onClick={() => setRollbackDeployment(null)}>✕</button></div>
            <div className="modal-body">
              <p style={{ marginBottom: '1rem' }}>Rolling back deployment <strong>{rollbackDeployment.deployment_number}</strong> for module <strong>{rollbackDeployment.module_name}</strong></p>
              <div className="form-group"><label className="form-label required">Reason</label><textarea className="form-input" value={rollbackReason} onChange={e => setRollbackReason(e.target.value)} placeholder="Enter reason for rollback..." /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setRollbackDeployment(null)}>Cancel</button><button className="btn btn-danger" onClick={handleRollback} disabled={!rollbackReason.trim()}>Rollback</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}