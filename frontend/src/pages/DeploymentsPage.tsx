import React, { useState, useEffect } from 'react';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import { get_deployments, get_projects, create_deployment } from '../api-client';
import type { DeploymentResponse, DeploymentRequest, ProjectResponse, DeploymentListParams } from '../types';
import { DEPLOYMENT_ENVIRONMENT_OPTIONS, DEPLOYMENT_STATUS_OPTIONS } from '../types';

function DeploymentsPage() {
  const [deployments, setDeployments] = useState<DeploymentResponse[]>([]);
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<DeploymentRequest>({
    project_id: '',
    environment: 'development',
    version: ''
  });
  const [filters, setFilters] = useState<DeploymentListParams>({
    environment: [],
    status: []
  });
  const [toast, setToast] = useState<string | null>(null);

  const loadData = async (filterParams: DeploymentListParams = {}) => {
    try {
      setLoading(true);
      const [deploymentsData, projectsData] = await Promise.all([
        get_deployments(filterParams),
        get_projects({ page_size: 100 })
      ]);
      setDeployments(deploymentsData.items);
      setProjects(projectsData.items);
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(filters);
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleCreate = () => {
    setForm({
      project_id: '',
      environment: 'development',
      version: ''
    });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const created = await create_deployment(form);
      setDeployments(prev => [created, ...prev]);
      setToast('Deployment created successfully');
      setShowModal(false);
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const updateFilters = (newFilters: Partial<DeploymentListParams>) => {
    setFilters(prev => ({ ...prev, ...newFilters }));
  };

  const handleEnvironmentChange = (env: string, checked: boolean) => {
    const current = filters.environment || [];
    const updated = checked 
      ? [...current, env as any]
      : current.filter(e => e !== env);
    updateFilters({ environment: updated });
  };

  const handleStatusChange = (status: string, checked: boolean) => {
    const current = filters.status || [];
    const updated = checked 
      ? [...current, status as any]
      : current.filter(s => s !== status);
    updateFilters({ status: updated });
  };

  const formatDuration = (seconds: number | null) => {
    if (!seconds) return 'N/A';
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}m ${secs}s`;
  };

  const columns: Column<DeploymentResponse>[] = [
    { key: 'project_name', header: 'Project' },
    {
      key: 'environment',
      header: 'Environment',
      render: (value) => (
        <span className={`pill pill-${value}`}>{String(value)}</span>
      )
    },
    { key: 'version', header: 'Version' },
    {
      key: 'status',
      header: 'Status',
      render: (value) => (
        <span className={`pill pill-${value}`}>{String(value)}</span>
      )
    },
    {
      key: 'duration_seconds',
      header: 'Duration',
      render: (value) => formatDuration(value as number | null)
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => new Date(String(value)).toLocaleDateString()
    }
  ];

  if (loading) {
    return <div className="loading">Loading deployments...</div>;
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Deployments</h1>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <button className="btn btn-secondary btn-icon" onClick={() => loadData(filters)}>
            ↻
          </button>
          <button className="btn btn-primary" onClick={handleCreate}>
            + Deploy
          </button>
        </div>
      </div>

      {error && <div className="error">Error: {error}</div>}

      <div className="filters">
        <div className="form-group">
          <label className="form-label">Project</label>
          <select
            className="form-select"
            value={filters.project_id || ''}
            onChange={(e) => updateFilters({ project_id: e.target.value || undefined })}
          >
            <option value="">All projects</option>
            {projects.map(project => (
              <option key={project.id} value={project.id}>{project.name}</option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label className="form-label">Environment</label>
          <div className="checkbox-group">
            {DEPLOYMENT_ENVIRONMENT_OPTIONS.map(env => (
              <div key={env} className="checkbox-item">
                <input
                  type="checkbox"
                  id={`env-${env}`}
                  checked={(filters.environment || []).includes(env)}
                  onChange={(e) => handleEnvironmentChange(env, e.target.checked)}
                />
                <label htmlFor={`env-${env}`}>{env}</label>
              </div>
            ))}
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Status</label>
          <div className="checkbox-group">
            {DEPLOYMENT_STATUS_OPTIONS.map(status => (
              <div key={status} className="checkbox-item">
                <input
                  type="checkbox"
                  id={`status-${status}`}
                  checked={(filters.status || []).includes(status)}
                  onChange={(e) => handleStatusChange(status, e.target.checked)}
                />
                <label htmlFor={`status-${status}`}>{status}</label>
              </div>
            ))}
          </div>
        </div>
      </div>

      <DataTable data={deployments} columns={columns} />

      {showModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Create Deployment</h2>
              <button className="btn btn-secondary btn-icon" onClick={() => setShowModal(false)}>
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className="modal-form">
              <div className="form-group">
                <label className="form-label">Project *</label>
                <select
                  className="form-select"
                  required
                  value={form.project_id}
                  onChange={(e) => setForm(prev => ({ ...prev, project_id: e.target.value }))}
                >
                  <option value="">Select project</option>
                  {projects.map(project => (
                    <option key={project.id} value={project.id}>{project.name}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Environment *</label>
                <select
                  className="form-select"
                  required
                  value={form.environment}
                  onChange={(e) => setForm(prev => ({ ...prev, environment: e.target.value as any }))}
                >
                  {DEPLOYMENT_ENVIRONMENT_OPTIONS.map(env => (
                    <option key={env} value={env}>{env}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Version *</label>
                <input
                  type="text"
                  className="form-input"
                  required
                  placeholder="e.g., 1.0.0, main, feature-branch"
                  value={form.version}
                  onChange={(e) => setForm(prev => ({ ...prev, version: e.target.value }))}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea
                  className="form-textarea"
                  placeholder="Deployment notes..."
                  value={form.notes || ''}
                  onChange={(e) => setForm(prev => ({ ...prev, notes: e.target.value || null }))}
                />
              </div>

              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Deploy
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}

export default DeploymentsPage;