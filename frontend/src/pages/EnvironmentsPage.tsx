import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { list_environments, create_environment, update_environment, delete_environment, deploy_to_environment, list_projects, list_pipelines } from '../api-client';
import type { Environment, EnvironmentCreate, EnvironmentUpdate, EnvironmentListParams, EnvironmentListResponse, Project, Pipeline } from '../types';
import { ENVIRONMENT_TYPE_OPTIONS } from '../types';

function getTypePillClass(type: string): string {
  switch (type) {
    case 'development': return 'pill pill-blue';
    case 'staging': return 'pill pill-yellow';
    case 'production': return 'pill pill-green';
    default: return 'pill';
  }
}

export default function EnvironmentsPage() {
  const [data, setData] = useState<EnvironmentListResponse | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<EnvironmentListParams>({ page: 1, page_size: 20 });
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<Environment | null>(null);
  const [form, setForm] = useState<EnvironmentCreate>({ project_id: '', name: '', type: 'development', url: '' });
  const [saving, setSaving] = useState(false);
  const [deployModalOpen, setDeployModalOpen] = useState(false);
  const [deployEnv, setDeployEnv] = useState<Environment | null>(null);
  const [pipelines, setPipelines] = useState<Pipeline[]>([]);
  const [selectedPipeline, setSelectedPipeline] = useState('');
  const [deploying, setDeploying] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const loadData = async (params: EnvironmentListParams) => {
    setLoading(true);
    try {
      const result = await list_environments(params);
      setData(result);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadProjects = async () => {
    try {
      const result = await list_projects({ page_size: 100 });
      setProjects(result.items);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadProjects();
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

  const openCreateModal = () => {
    setEditItem(null);
    setForm({ project_id: projects[0]?.id || '', name: '', type: 'development', url: '' });
    setModalOpen(true);
  };

  const openEditModal = (item: Environment) => {
    setEditItem(item);
    setForm({ project_id: item.project_id, name: item.name, type: item.type, url: item.url || '' });
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editItem) {
        const updated: EnvironmentUpdate = { name: form.name, type: form.type, url: form.url || null };
        await update_environment(editItem.id, updated);
        setToast('Environment updated successfully');
      } else {
        await create_environment(form);
        setToast('Environment created successfully');
      }
      setModalOpen(false);
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this environment?')) return;
    try {
      await delete_environment(id);
      setToast('Environment deleted successfully');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const openDeployModal = async (env: Environment) => {
    setDeployEnv(env);
    setSelectedPipeline('');
    try {
      const result = await list_pipelines({ project_id: env.project_id, status: 'success', page_size: 50 });
      setPipelines(result.items);
    } catch (e) {
      console.error(e);
      setPipelines([]);
    }
    setDeployModalOpen(true);
  };

  const handleDeploy = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deployEnv || !selectedPipeline) return;
    setDeploying(true);
    try {
      await deploy_to_environment(deployEnv.id, { pipeline_id: selectedPipeline });
      setToast('Deployment triggered successfully');
      setDeployModalOpen(false);
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setDeploying(false);
    }
  };

  const columns: Column<Environment>[] = [
    { key: 'name', header: 'Name' },
    { key: 'project_name', header: 'Project' },
    { key: 'type', header: 'Type', render: v => <span className={getTypePillClass(String(v))}>{String(v)}</span> },
    { key: 'url', header: 'URL', render: v => v ? <a href={String(v)} target="_blank" rel="noopener noreferrer" onClick={e => e.stopPropagation()}>View</a> : '-' },
    { key: 'current_version', header: 'Version', render: v => v ? <code>{String(v).slice(0, 7)}</code> : '-' },
    { key: 'last_deployed_at', header: 'Last Deployed', render: v => v ? new Date(String(v)).toLocaleDateString() : '-' }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Environments</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ New Environment</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Project</label>
          <select
            className="filter-select"
            value={filters.project_id || ''}
            onChange={e => setFilters(prev => ({ ...prev, project_id: e.target.value || undefined, page: 1 }))}
          >
            <option value="">All</option>
            {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Type</label>
          <select
            className="filter-select"
            value={filters.type || ''}
            onChange={e => setFilters(prev => ({ ...prev, type: e.target.value as EnvironmentListParams['type'] || undefined, page: 1 }))}
          >
            <option value="">All</option>
            {ENVIRONMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        <DataTable
          data={data?.items || []}
          columns={columns}
          loading={loading}
          emptyMessage="No environments found"
          actions={row => (
            <>
              <button className="action-btn" title="Deploy" onClick={() => openDeployModal(row)}>🚀</button>
              <button className="action-btn" title="Edit" onClick={() => openEditModal(row)}>✏️</button>
              <button className="action-btn" title="Delete" onClick={() => handleDelete(row.id)}>🗑️</button>
            </>
          )}
        />
        {data && data.total_pages > 1 && (
          <div className="pagination">
            <div className="pagination-info">Page {data.page} of {data.total_pages} ({data.total} items)</div>
            <div className="pagination-controls">
              <button className="btn btn-secondary btn-sm" disabled={data.page <= 1} onClick={() => setFilters(prev => ({ ...prev, page: (prev.page || 1) - 1 }))}>Previous</button>
              <button className="btn btn-secondary btn-sm" disabled={data.page >= data.total_pages} onClick={() => setFilters(prev => ({ ...prev, page: (prev.page || 1) + 1 }))}>Next</button>
            </div>
          </div>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Environment' : 'New Environment'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                {!editItem && (
                  <div className="form-group">
                    <label className="form-label">Project <span className="required">*</span></label>
                    <select className="form-select" required value={form.project_id} onChange={e => setForm(prev => ({ ...prev, project_id: e.target.value }))}>
                      <option value="">Select a project</option>
                      {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                    </select>
                  </div>
                )}
                <div className="form-group">
                  <label className="form-label">Name <span className="required">*</span></label>
                  <input type="text" className="form-input" required value={form.name} onChange={e => setForm(prev => ({ ...prev, name: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Type <span className="required">*</span></label>
                  <select className="form-select" required value={form.type} onChange={e => setForm(prev => ({ ...prev, type: e.target.value as EnvironmentCreate['type'] }))}>
                    {ENVIRONMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">URL</label>
                  <input type="url" className="form-input" value={form.url || ''} onChange={e => setForm(prev => ({ ...prev, url: e.target.value || null }))} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {deployModalOpen && deployEnv && (
        <div className="modal-overlay" onClick={() => setDeployModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Deploy to {deployEnv.name}</h2>
              <button className="modal-close" onClick={() => setDeployModalOpen(false)}>&times;</button>
            </div>
            <form onSubmit={handleDeploy}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Select Build <span className="required">*</span></label>
                  <select className="form-select" required value={selectedPipeline} onChange={e => setSelectedPipeline(e.target.value)}>
                    <option value="">Select a successful build</option>
                    {pipelines.map(p => (
                      <option key={p.id} value={p.id}>#{p.pipeline_number} - {p.branch} ({p.commit_sha.slice(0, 7)})</option>
                    ))}
                  </select>
                  {pipelines.length === 0 && <p style={{ marginTop: '0.5rem', fontSize: '0.875rem', color: 'var(--color-text-muted)' }}>No successful builds available</p>}
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setDeployModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={deploying || !selectedPipeline}>{deploying ? 'Deploying...' : 'Deploy'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}