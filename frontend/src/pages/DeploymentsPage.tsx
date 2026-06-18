import { useState, useEffect } from 'react';
import { list_deployments, create_deployment, rollback_deployment, list_applications } from '../api-client';
import type { Deployment, DeploymentCreate, DeploymentListParams, Application, DeploymentStatus, Environment, DeploymentStrategy } from '../types';
import { DEPLOYMENT_STATUS_OPTIONS, ENVIRONMENT_OPTIONS, DEPLOYMENT_STRATEGY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

function getDeploymentStatusPill(s: string) {
  const map: Record<string, string> = { pending: 'pill-gray', building: 'pill-blue', deploying: 'pill-blue', succeeded: 'pill-green', failed: 'pill-red', rolled_back: 'pill-yellow' };
  return <span className={`pill ${map[s] || 'pill-gray'}`}>{s.replace('_', ' ')}</span>;
}

function getEnvPill(env: string) {
  const map: Record<string, string> = { dev: 'pill-gray', staging: 'pill-yellow', production: 'pill-green' };
  return <span className={`pill ${map[env] || 'pill-gray'}`}>{env}</span>;
}

export default function DeploymentsPage() {
  const [deployments, setDeployments] = useState<Deployment[]>([]);
  const [apps, setApps] = useState<Application[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<DeploymentListParams>({ page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<DeploymentCreate>({ application_id: '', environment: 'dev', image_tag: '', deployment_strategy: 'rolling' });
  const [submitting, setSubmitting] = useState(false);
  const [rollingBack, setRollingBack] = useState<string | null>(null);

  const loadData = async (params: DeploymentListParams) => {
    setLoading(true);
    try {
      const res = await list_deployments(params);
      setDeployments(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadApps = async () => {
    try {
      const res = await list_applications({ page_size: 100 });
      setApps(res.items);
    } catch (e) { /* ignore */ }
  };

  useEffect(() => {
    loadApps();
  }, []);

  useEffect(() => {
    loadData(filters);
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const handleCreate = async () => {
    setSubmitting(true);
    try {
      await create_deployment(form);
      setShowModal(false);
      setForm({ application_id: '', environment: 'dev', image_tag: '', deployment_strategy: 'rolling' });
      setToast('Deployment triggered');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRollback = async (deployment: Deployment) => {
    if (!window.confirm(`Rollback deployment for "${deployment.application_name}"?`)) return;
    setRollingBack(deployment.id);
    try {
      await rollback_deployment(deployment.id);
      setToast('Rollback initiated');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setRollingBack(null);
    }
  };

  const columns: Column<Deployment>[] = [
    { key: 'application_name', header: 'Application' },
    { key: 'environment', header: 'Environment', render: (v) => getEnvPill(v as string) },
    { key: 'status', header: 'Status', render: (v) => getDeploymentStatusPill(v as string) },
    { key: 'image_tag', header: 'Image Tag' },
    { key: 'deployment_strategy', header: 'Strategy', render: (v) => (v as string).replace('_', ' ') },
    { key: 'started_at', header: 'Started', render: (v) => v ? new Date(v as string).toLocaleString() : '-' },
    { key: 'completed_at', header: 'Completed', render: (v) => v ? new Date(v as string).toLocaleString() : '-' },
  ];

  return (
    <div>
      <div className="page-header">
        <h2>Deployments</h2>
        <div style={{ display: 'flex', gap: 12 }}>
          <button className="btn btn-secondary" onClick={() => loadData(filters)} title="Refresh">🔄 Refresh</button>
          <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ New Deployment</button>
        </div>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label>Application</label>
          <select value={filters.application_id || ''} onChange={e => setFilters(f => ({ ...f, application_id: e.target.value || undefined, page: 1 }))}>
            <option value="">All Applications</option>
            {apps.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label>Status</label>
          <select value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: (e.target.value as DeploymentStatus) || undefined, page: 1 }))}>
            <option value="">All Statuses</option>
            {DEPLOYMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label>Environment</label>
          <select value={filters.environment || ''} onChange={e => setFilters(f => ({ ...f, environment: (e.target.value as Environment) || undefined, page: 1 }))}>
            <option value="">All Environments</option>
            {ENVIRONMENT_OPTIONS.map(env => <option key={env} value={env}>{env}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : (
          <>
            <DataTable
              data={deployments}
              columns={columns}
              actions={(row) => (
                (row.status === 'succeeded' || row.status === 'failed') && (
                  <button
                    className="btn btn-sm btn-secondary"
                    onClick={() => handleRollback(row)}
                    disabled={rollingBack === row.id}
                  >
                    {rollingBack === row.id ? 'Rolling back...' : 'Rollback'}
                  </button>
                )
              )}
            />
            {deployments.length > 0 && (
              <div className="pagination">
                <span className="pagination-info">Showing {deployments.length} of {total} deployments</span>
                <div className="pagination-buttons">
                  <button className="btn btn-secondary btn-sm" disabled={page <= 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
                  <button className="btn btn-secondary btn-sm" disabled={page >= totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>New Deployment</h3>
              <button onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="required">Application</label>
                <select value={form.application_id} onChange={e => setForm(f => ({ ...f, application_id: e.target.value }))}>
                  <option value="">Select Application</option>
                  {apps.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="required">Environment</label>
                <select value={form.environment} onChange={e => setForm(f => ({ ...f, environment: e.target.value as Environment }))}>
                  {ENVIRONMENT_OPTIONS.map(env => <option key={env} value={env}>{env}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="required">Image Tag</label>
                <input type="text" value={form.image_tag} onChange={e => setForm(f => ({ ...f, image_tag: e.target.value }))} placeholder="e.g., v1.2.3" />
              </div>
              <div className="form-group">
                <label>Commit SHA</label>
                <input type="text" value={form.commit_sha || ''} onChange={e => setForm(f => ({ ...f, commit_sha: e.target.value }))} placeholder="e.g., abc1234" />
              </div>
              <div className="form-group">
                <label>Deployment Strategy</label>
                <select value={form.deployment_strategy || 'rolling'} onChange={e => setForm(f => ({ ...f, deployment_strategy: e.target.value as DeploymentStrategy }))}>
                  {DEPLOYMENT_STRATEGY_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={submitting || !form.application_id || !form.image_tag}>{submitting ? 'Deploying...' : 'Deploy'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.toLowerCase().includes('error') ? 'error' : 'success'}`}>{toast}</div>}
    </div>
  );
}