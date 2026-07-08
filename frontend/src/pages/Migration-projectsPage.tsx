import { useState, useEffect } from 'react';
import { get_migration_projects, create_migration_project, update_migration_project, delete_migration_project } from '../api-client';
import { PROJECT_STATUS_OPTIONS } from '../types';
import type { MigrationProjectResponse, MigrationProjectListParams, CreateMigrationProjectInput, UpdateMigrationProjectInput, ProjectStatus } from '../types';
import DataTable, { type Column } from '../components/DataTable';

export default function MigrationProjectsPage() {
  const [projects, setProjects] = useState<MigrationProjectResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<MigrationProjectListParams>({});
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingProject, setEditingProject] = useState<MigrationProjectResponse | null>(null);
  const [createForm, setCreateForm] = useState<CreateMigrationProjectInput>({
    name: '',
    description: '',
    target_bundle_size_kb: 1000,
    target_load_time_ms: 2000
  });
  const [editForm, setEditForm] = useState<UpdateMigrationProjectInput | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadProjects = async (params: MigrationProjectListParams = {}) => {
    try {
      setLoading(true);
      const response = await get_migration_projects(params);
      setProjects(response.items);
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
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

  const handleSearch = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    setSearchDebounce(setTimeout(() => {
      setFilters(prev => ({ ...prev, search: value || undefined }));
    }, 300));
  };

  const handleStatusFilter = (status: string) => {
    setFilters(prev => ({ 
      ...prev, 
      status: status ? status as ProjectStatus : undefined 
    }));
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const newProject = await create_migration_project(createForm);
      setProjects(prev => [newProject, ...prev]);
      setShowCreateModal(false);
      setCreateForm({
        name: '',
        description: '',
        target_bundle_size_kb: 1000,
        target_load_time_ms: 2000
      });
      setToast('Project created successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProject || !editForm) return;
    
    try {
      const updatedProject = await update_migration_project(editingProject.id, editForm);
      setProjects(prev => prev.map(p => p.id === editingProject.id ? updatedProject : p));
      setShowEditModal(false);
      setEditingProject(null);
      setEditForm(null);
      setToast('Project updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleDelete = async (project: MigrationProjectResponse) => {
    if (!window.confirm(`Delete project "${project.name}"?`)) return;
    
    try {
      await delete_migration_project(project.id);
      setProjects(prev => prev.filter(p => p.id !== project.id));
      setToast('Project deleted successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleStatusChange = async (project: MigrationProjectResponse, newStatus: ProjectStatus) => {
    try {
      const updatedProject = await update_migration_project(project.id, {
        name: project.name,
        description: project.description,
        status: newStatus,
        target_bundle_size_kb: project.target_bundle_size_kb,
        target_load_time_ms: project.target_load_time_ms,
        current_bundle_size_kb: project.current_bundle_size_kb,
        current_load_time_ms: project.current_load_time_ms,
        start_date: project.start_date,
        end_date: project.end_date
      });
      setProjects(prev => prev.map(p => p.id === project.id ? updatedProject : p));
      setToast('Status updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const openEditModal = (project: MigrationProjectResponse) => {
    setEditingProject(project);
    setEditForm({
      name: project.name,
      description: project.description,
      status: project.status,
      target_bundle_size_kb: project.target_bundle_size_kb,
      target_load_time_ms: project.target_load_time_ms,
      current_bundle_size_kb: project.current_bundle_size_kb,
      current_load_time_ms: project.current_load_time_ms,
      start_date: project.start_date,
      end_date: project.end_date
    });
    setShowEditModal(true);
  };

  const columns: Column<MigrationProjectResponse>[] = [
    { key: 'name', header: 'Name' },
    { 
      key: 'status', 
      header: 'Status',
      render: (value, row) => (
        <select 
          className="form-select"
          value={value as string}
          onChange={(e) => handleStatusChange(row, e.target.value as ProjectStatus)}
        >
          {PROJECT_STATUS_OPTIONS.map(status => (
            <option key={status} value={status}>{status}</option>
          ))}
        </select>
      )
    },
    { 
      key: 'progress_percentage', 
      header: 'Progress',
      render: (value) => (
        <div>
          <div className="progress-bar">
            <div className="progress-fill" style={{ width: `${value}%` }}></div>
          </div>
          <span className="text-sm text-gray-600">{value}%</span>
        </div>
      )
    },
    { key: 'target_bundle_size_kb', header: 'Target Bundle (KB)' },
    { 
      key: 'current_bundle_size_kb', 
      header: 'Current Bundle (KB)',
      render: (value) => value || 'N/A'
    },
    { key: 'target_load_time_ms', header: 'Target Load Time (ms)' },
    { 
      key: 'start_date', 
      header: 'Start Date',
      render: (value) => value ? new Date(value as string).toLocaleDateString() : 'N/A'
    },
    { 
      key: 'end_date', 
      header: 'End Date',
      render: (value) => value ? new Date(value as string).toLocaleDateString() : 'N/A'
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="btn btn-sm btn-secondary" onClick={() => openEditModal(row)}>
            Edit
          </button>
          <button className="btn btn-sm btn-danger" onClick={() => handleDelete(row)}>
            Delete
          </button>
        </div>
      )
    }
  ];

  return (
    <div className="page">
      <div className="page-header">
        <h1 className="page-title">Migration Projects</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          + Add Project
        </button>
      </div>

      <div className="filters">
        <div className="form-group">
          <label className="form-label">Search</label>
          <input
            type="text"
            className="form-input"
            placeholder="Search projects..."
            onChange={(e) => handleSearch(e.target.value)}
          />
        </div>
        <div className="form-group">
          <label className="form-label">Status</label>
          <select
            className="form-select"
            value={filters.status || ''}
            onChange={(e) => handleStatusFilter(e.target.value)}
          >
            <option value="">All Statuses</option>
            {PROJECT_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
      </div>

      {error && (
        <div className="card">
          <div className="card-body">
            <div style={{ color: 'var(--danger)' }}>Error: {error}</div>
          </div>
        </div>
      )}

      <DataTable 
        data={projects} 
        columns={columns} 
        loading={loading}
        emptyMessage="No projects found"
      />

      {showCreateModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Create Project</h2>
            </div>
            <form onSubmit={handleCreate}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Name *</label>
                    <input
                      type="text"
                      className="form-input"
                      value={createForm.name}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, name: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Description *</label>
                    <textarea
                      className="form-textarea"
                      value={createForm.description}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, description: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Target Bundle Size (KB) *</label>
                      <input
                        type="number"
                        className="form-input"
                        value={createForm.target_bundle_size_kb}
                        onChange={(e) => setCreateForm(prev => ({ ...prev, target_bundle_size_kb: Number(e.target.value) }))}
                        required
                        min="100"
                        max="5000"
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Target Load Time (ms) *</label>
                      <input
                        type="number"
                        className="form-input"
                        value={createForm.target_load_time_ms}
                        onChange={(e) => setCreateForm(prev => ({ ...prev, target_load_time_ms: Number(e.target.value) }))}
                        required
                        min="100"
                        max="10000"
                      />
                    </div>
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Start Date</label>
                      <input
                        type="date"
                        className="form-input"
                        value={createForm.start_date || ''}
                        onChange={(e) => setCreateForm(prev => ({ ...prev, start_date: e.target.value || undefined }))}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">End Date</label>
                      <input
                        type="date"
                        className="form-input"
                        value={createForm.end_date || ''}
                        onChange={(e) => setCreateForm(prev => ({ ...prev, end_date: e.target.value || undefined }))}
                      />
                    </div>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create Project
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && editForm && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Edit Project</h2>
            </div>
            <form onSubmit={handleEdit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Name *</label>
                    <input
                      type="text"
                      className="form-input"
                      value={editForm.name}
                      onChange={(e) => setEditForm(prev => prev ? ({ ...prev, name: e.target.value }) : null)}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Description *</label>
                    <textarea
                      className="form-textarea"
                      value={editForm.description}
                      onChange={(e) => setEditForm(prev => prev ? ({ ...prev, description: e.target.value }) : null)}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select
                      className="form-select"
                      value={editForm.status}
                      onChange={(e) => setEditForm(prev => prev ? ({ ...prev, status: e.target.value as ProjectStatus }) : null)}
                    >
                      {PROJECT_STATUS_OPTIONS.map(status => (
                        <option key={status} value={status}>{status}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Target Bundle Size (KB) *</label>
                      <input
                        type="number"
                        className="form-input"
                        value={editForm.target_bundle_size_kb}
                        onChange={(e) => setEditForm(prev => prev ? ({ ...prev, target_bundle_size_kb: Number(e.target.value) }) : null)}
                        required
                        min="100"
                        max="5000"
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Target Load Time (ms) *</label>
                      <input
                        type="number"
                        className="form-input"
                        value={editForm.target_load_time_ms}
                        onChange={(e) => setEditForm(prev => prev ? ({ ...prev, target_load_time_ms: Number(e.target.value) }) : null)}
                        required
                        min="100"
                        max="10000"
                      />
                    </div>
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Current Bundle Size (KB)</label>
                      <input
                        type="number"
                        className="form-input"
                        value={editForm.current_bundle_size_kb || ''}
                        onChange={(e) => setEditForm(prev => prev ? ({ ...prev, current_bundle_size_kb: e.target.value ? Number(e.target.value) : null }) : null)}
                        min="0"
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Current Load Time (ms)</label>
                      <input
                        type="number"
                        className="form-input"
                        value={editForm.current_load_time_ms || ''}
                        onChange={(e) => setEditForm(prev => prev ? ({ ...prev, current_load_time_ms: e.target.value ? Number(e.target.value) : null }) : null)}
                        min="0"
                      />
                    </div>
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Start Date</label>
                      <input
                        type="date"
                        className="form-input"
                        value={editForm.start_date || ''}
                        onChange={(e) => setEditForm(prev => prev ? ({ ...prev, start_date: e.target.value || null }) : null)}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">End Date</label>
                      <input
                        type="date"
                        className="form-input"
                        value={editForm.end_date || ''}
                        onChange={(e) => setEditForm(prev => prev ? ({ ...prev, end_date: e.target.value || null }) : null)}
                      />
                    </div>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update Project
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${error ? 'error' : 'success'}`}>
          {toast}
        </div>
      )}
    </div>
  );
}