import { useState, useEffect } from 'react'
import { get_projects, create_project, update_project, delete_project } from '../api-client'
import { PROJECT_STATUS_OPTIONS, PROJECT_PHASE_OPTIONS } from '../types'
import type { Project, ProjectCreate, ProjectUpdate, ProjectListParams, ProjectStatus, ProjectPhase } from '../types'
import DataTable, { Column } from '../components/DataTable'

function ProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ProjectListParams>({});
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [createForm, setCreateForm] = useState<ProjectCreate>({
    name: '',
    description: '',
    phase: '0' as ProjectPhase,
    status: 'planning' as ProjectStatus,
    start_date: '',
    budget: 0,
    team_size: 1
  });
  const [updateForm, setUpdateForm] = useState<ProjectUpdate>({});
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);

  const loadProjects = async (params: ProjectListParams = {}) => {
    try {
      setError(null);
      const response = await get_projects(params);
      setProjects(response.items);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const newProject = await create_project(createForm);
      setProjects(prev => [newProject, ...prev]);
      setShowCreateModal(false);
      setCreateForm({
        name: '',
        description: '',
        phase: '0' as ProjectPhase,
        status: 'planning' as ProjectStatus,
        start_date: '',
        budget: 0,
        team_size: 1
      });
      setToast('Project created successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProject) return;
    setSubmitting(true);
    try {
      const updatedProject = await update_project(editingProject.id, updateForm);
      setProjects(prev => prev.map(p => p.id === editingProject.id ? updatedProject : p));
      setEditingProject(null);
      setUpdateForm({});
      setToast('Project updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this project?')) return;
    setDeleting(id);
    try {
      await delete_project(id);
      setProjects(prev => prev.filter(p => p.id !== id));
      setToast('Project deleted successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setDeleting(null);
    }
  };

  const handleStatusUpdate = async (project: Project, newStatus: string) => {
    try {
      const updated = await update_project(project.id, { status: newStatus as ProjectStatus });
      setProjects(prev => prev.map(p => p.id === project.id ? updated : p));
      setToast('Status updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleRefresh = () => {
    setLoading(true);
    loadProjects(filters);
  };

  useEffect(() => {
    loadProjects(filters);
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const columns: Column<Project>[] = [
    { key: 'name', header: 'Name' },
    { 
      key: 'phase', 
      header: 'Phase',
      render: (value) => (
        <span className={`badge badge-${value}`}>{value}</span>
      )
    },
    { 
      key: 'status', 
      header: 'Status',
      render: (value, row) => (
        <select
          value={value as string}
          onChange={(e) => handleStatusUpdate(row, e.target.value)}
          className="select"
          style={{ fontSize: '0.75rem', padding: '0.25rem' }}
        >
          {PROJECT_STATUS_OPTIONS.map(status => (
            <option key={status} value={status}>{status}</option>
          ))}
        </select>
      )
    },
    { key: 'start_date', header: 'Start Date' },
    { key: 'team_size', header: 'Team Size' },
    { key: 'component_count', header: 'Components' },
    { 
      key: 'completion_percentage', 
      header: 'Progress',
      render: (value) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <div className="progress-bar">
            <div className="progress-fill" style={{ width: `${value}%` }} />
          </div>
          <span style={{ fontSize: '0.75rem' }}>{Number(value).toFixed(0)}%</span>
        </div>
      )
    },
    { key: 'created_at', header: 'Created', render: (value) => new Date(value as string).toLocaleDateString() },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="action-buttons">
          <button
            onClick={() => {
              setEditingProject(row);
              setUpdateForm({
                name: row.name,
                description: row.description,
                status: row.status,
                end_date: row.end_date,
                budget: row.budget,
                team_size: row.team_size
              });
            }}
            className="icon-btn"
            title="Edit"
          >
            ✏️
          </button>
          <button
            onClick={() => handleDelete(row.id)}
            disabled={deleting === row.id}
            className="icon-btn"
            title="Delete"
          >
            {deleting === row.id ? '⏳' : '🗑️'}
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="select"
            value={filters.status || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value as ProjectStatus || undefined }))}
          >
            <option value="">All</option>
            {PROJECT_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Phase</label>
          <select
            className="select"
            value={filters.phase || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, phase: e.target.value as ProjectPhase || undefined }))}
          >
            <option value="">All</option>
            {PROJECT_PHASE_OPTIONS.map(phase => (
              <option key={phase} value={phase}>{phase}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input
            type="text"
            className="input"
            placeholder="Search projects..."
            value={filters.search || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value || undefined }))}
          />
        </div>
        <div style={{ display: 'flex', alignItems: 'end', gap: '0.5rem' }}>
          <button onClick={handleRefresh} className="icon-btn refresh-btn" title="Refresh">
            ↻
          </button>
          <button onClick={() => setShowCreateModal(true)} className="btn btn-primary">
            + Add Project
          </button>
        </div>
      </div>

      {error && (
        <div className="card" style={{ marginBottom: '1rem' }}>
          <div className="card-body">
            <p style={{ color: 'var(--error-color)' }}>Error: {error}</p>
          </div>
        </div>
      )}

      <div className="card">
        <DataTable data={projects} columns={columns} loading={loading} />
      </div>

      {showCreateModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Create Project</h3>
              <button onClick={() => setShowCreateModal(false)} className="icon-btn">✕</button>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.name}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, name: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-input textarea"
                    value={createForm.description}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, description: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label required">Phase</label>
                  <select
                    className="form-input select"
                    value={createForm.phase}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, phase: e.target.value as ProjectPhase }))}
                    required
                  >
                    {PROJECT_PHASE_OPTIONS.map(phase => (
                      <option key={phase} value={phase}>{phase}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">Status</label>
                  <select
                    className="form-input select"
                    value={createForm.status}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, status: e.target.value as ProjectStatus }))}
                    required
                  >
                    {PROJECT_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">Start Date</label>
                  <input
                    type="date"
                    className="form-input"
                    value={createForm.start_date}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, start_date: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">End Date</label>
                  <input
                    type="date"
                    className="form-input"
                    value={createForm.end_date || ''}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, end_date: e.target.value || null }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label required">Budget</label>
                  <input
                    type="number"
                    className="form-input"
                    value={createForm.budget}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, budget: Number(e.target.value) }))}
                    required
                    min="0"
                    step="0.01"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label required">Team Size</label>
                  <input
                    type="number"
                    className="form-input"
                    value={createForm.team_size}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, team_size: Number(e.target.value) }))}
                    required
                    min="1"
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" onClick={() => setShowCreateModal(false)} className="btn btn-secondary">Cancel</button>
                <button type="submit" disabled={submitting} className="btn btn-primary">
                  {submitting ? 'Creating...' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {editingProject && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Edit Project</h3>
              <button onClick={() => setEditingProject(null)} className="icon-btn">✕</button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={updateForm.name || ''}
                    onChange={(e) => setUpdateForm(prev => ({ ...prev, name: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-input textarea"
                    value={updateForm.description || ''}
                    onChange={(e) => setUpdateForm(prev => ({ ...prev, description: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-input select"
                    value={updateForm.status || ''}
                    onChange={(e) => setUpdateForm(prev => ({ ...prev, status: (e.target.value || undefined) as ProjectStatus | undefined }))}
                  >
                    <option value="">No change</option>
                    {PROJECT_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">End Date</label>
                  <input
                    type="date"
                    className="form-input"
                    value={updateForm.end_date || ''}
                    onChange={(e) => setUpdateForm(prev => ({ ...prev, end_date: e.target.value || null }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Budget</label>
                  <input
                    type="number"
                    className="form-input"
                    value={updateForm.budget || ''}
                    onChange={(e) => setUpdateForm(prev => ({ ...prev, budget: Number(e.target.value) }))}
                    min="0"
                    step="0.01"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Team Size</label>
                  <input
                    type="number"
                    className="form-input"
                    value={updateForm.team_size || ''}
                    onChange={(e) => setUpdateForm(prev => ({ ...prev, team_size: Number(e.target.value) }))}
                    min="1"
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" onClick={() => setEditingProject(null)} className="btn btn-secondary">Cancel</button>
                <button type="submit" disabled={submitting} className="btn btn-primary">
                  {submitting ? 'Updating...' : 'Update'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('Error') ? 'toast-error' : 'toast-success'}`}>
          {toast}
        </div>
      )}
    </div>
  );
}

export default ProjectsPage;