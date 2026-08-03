import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_deployments, create_deployment, update_deployment, delete_deployment } from '../api-client';
import type { DeploymentResponse, DeploymentCreate, DeploymentUpdate, DeploymentListParams, DeploymentStatus, Environment } from '../types';
import { DEPLOYMENT_STATUS_OPTIONS, ENVIRONMENT_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function DeploymentsPage() {
  const navigate = useNavigate();
  const [deployments, setDeployments] = useState<DeploymentResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<DeploymentListParams>({});
  const [showCreate, setShowCreate] = useState(false);
  const [editDeployment, setEditDeployment] = useState<DeploymentResponse | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [createForm, setCreateForm] = useState<DeploymentCreate>({
    version: '',
    environment: 'development',
    rollout_percentage: 5,
  });
  const [editForm, setEditForm] = useState<DeploymentUpdate>({});
  const loadDeployments = async (params: DeploymentListParams) => {
    setLoading(true);
    try {
      const res = await list_deployments(params);
      setDeployments(res.items);
      setTotal(res.total);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadDeployments(filters);
  }, [filters]);
  const handleSearch = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    const timeout = setTimeout(() => {
      setFilters(prev => ({ ...prev, search: value || undefined }));
    }, 300);
    setSearchDebounce(timeout);
  };
  const handleCreate = async () => {
    try {
      await create_deployment(createForm);
      setShowCreate(false);
      setCreateForm({ version: '', environment: 'development', rollout_percentage: 5 });
      setToast('Deployment created successfully');
      loadDeployments(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleEdit = async () => {
    if (!editDeployment) return;
    try {
      await update_deployment(editDeployment.id, editForm);
      setEditDeployment(null);
      setEditForm({});
      setToast('Deployment updated successfully');
      loadDeployments(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this deployment?')) return;
    try {
      await delete_deployment(id);
      setToast('Deployment deleted successfully');
      loadDeployments(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openEdit = (deployment: DeploymentResponse) => {
    setEditDeployment(deployment);
    setEditForm({
      version: deployment.version,
      environment: deployment.environment,
      status: deployment.status,
      rollout_percentage: deployment.rollout_percentage,
      error_rate: deployment.error_rate || undefined,
      api_latency_ms: deployment.api_latency_ms || undefined,
      notes: deployment.notes || '',
    });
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
  const rolloutClass = (pct: number) => {
    if (pct >= 100) return 'pill-green';
    if (pct >= 50) return 'pill-blue';
    if (pct >= 25) return 'pill-yellow';
    return 'pill-gray';
  };
  const columns: Column<DeploymentResponse>[] = [
    { key: 'deployment_number', header: 'ID' },
    { key: 'version', header: 'Version' },
    { key: 'environment', header: 'Environment', render: v => <span className={`pill ${envClass(v as Environment)}`}>{v}</span> },
    { key: 'status', header: 'Status', render: v => <span className={`pill ${statusClass(v as DeploymentStatus)}`}>{v}</span> },
    { key: 'rollout_percentage', header: 'Rollout', render: v => <span className={`pill ${rolloutClass(v as number)}`}>{v}%</span> },
    { key: 'error_rate', header: 'Error Rate', render: v => v != null ? `${v}%` : '-' },
    { key: 'api_latency_ms', header: 'Latency', render: v => v != null ? `${v}ms` : '-' },
    { key: 'deployed_at', header: 'Deployed', render: v => v ? new Date(v as string).toLocaleDateString() : '-' },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Deployments</h1>
        <button className="btn btn-primary" onClick={() => setShowCreate(true)}>+ New Deployment</button>
      </div>
      <div className="card">
        <div className="filters">
          <div className="filter-group">
            <label className="filter-label">Search</label>
            <input className="filter-input" placeholder="Search deployments..." onChange={e => handleSearch(e.target.value)} />
          </div>
          <div className="filter-group">
            <label className="filter-label">Status</label>
            <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(p => ({ ...p, status: e.target.value as DeploymentStatus || undefined }))}>
              <option value="">All</option>
              {DEPLOYMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div className="filter-group">
            <label className="filter-label">Environment</label>
            <select className="filter-select" value={filters.environment || ''} onChange={e => setFilters(p => ({ ...p, environment: e.target.value as Environment || undefined }))}>
              <option value="">All</option>
              {ENVIRONMENT_OPTIONS.map(e => <option key={e} value={e}>{e}</option>)}
            </select>
          </div>
        </div>
        {loading ? (
          <div className="loading">Loading...</div>
        ) : deployments.length === 0 ? (
          <div className="empty-state">No deployments found</div>
        ) : (
          <DataTable
            data={deployments}
            columns={columns}
            onRowClick={row => navigate(`/deployments/${row.id}`)}
            actions={row => (
              <>
                <button className="icon-btn" onClick={() => openEdit(row)} title="Edit">✏️</button>
                <button className="icon-btn danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
              </>
            )}
          />
        )}
        {total > 0 && <div style={{ marginTop: '1rem', color: 'var(--text-muted)', fontSize: '0.875rem' }}>Total: {total} deployments</div>}
      </div>
      {showCreate && (
        <div className="modal-overlay" onClick={() => setShowCreate(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create Deployment</h2>
              <button className="modal-close" onClick={() => setShowCreate(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Version</label>
                <input className="form-input" value={createForm.version} onChange={e => setCreateForm(p => ({ ...p, version: e.target.value }))} placeholder="e.g., v1.2.3" />
              </div>
              <div className="form-group">
                <label className="form-label required">Environment</label>
                <select className="form-select" value={createForm.environment} onChange={e => setCreateForm(p => ({ ...p, environment: e.target.value as Environment }))}>
                  {ENVIRONMENT_OPTIONS.map(env => <option key={env} value={env}>{env}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Rollout Percentage</label>
                <input className="form-input" type="number" min="0" max="100" value={createForm.rollout_percentage || ''} onChange={e => setCreateForm(p => ({ ...p, rollout_percentage: e.target.value ? Number(e.target.value) : undefined }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={createForm.notes || ''} onChange={e => setCreateForm(p => ({ ...p, notes: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={!createForm.version}>Create</button>
            </div>
          </div>
        </div>
      )}
      {editDeployment && (
        <div className="modal-overlay" onClick={() => setEditDeployment(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Deployment: {editDeployment.deployment_number}</h2>
              <button className="modal-close" onClick={() => setEditDeployment(null)}>&times;</button>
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
              <button className="btn btn-secondary" onClick={() => setEditDeployment(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit}>Save Changes</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}