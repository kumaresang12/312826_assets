import React, { useState, useEffect } from 'react';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import { get_projects, get_users, create_project, update_project, delete_project } from '../api-client';
import type { ProjectResponse, ProjectRequest, UserResponse, ProjectListParams } from '../types';
import { PROJECT_STATUS_OPTIONS } from '../types';

function ProjectsPage() {
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingProject, setEditingProject] = useState<ProjectResponse | null>(null);
  const [form, setForm] = useState<ProjectRequest>({
    name: '',
    description: '',
    owner_id: '',
    status: 'active'
  });
  const [filters, setFilters] = useState<ProjectListParams>({});
  const [toast, setToast] = useState<string | null>(null);

  const loadData = async (filterParams: ProjectListParams = {}) => {
    try {
      setLoading(true);
      const [projectsData, usersData] = await Promise.all([
        get_projects(filterParams),
        get_users({ page_size: 100 })
      ]);
      setProjects(projectsData.items);
      setUsers(usersData.items);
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
    setEditingProject(null);
    setForm({
      name: '',
      description: '',
      owner_id: '',
      status: 'active'
    });
    setShowModal(true);
  };

  const handleEdit = (project: ProjectResponse) => {
    setEditingProject(project);
    setForm({
      name: project.name,
      description: project.description,
      owner_id: project.owner_id,
      status: project.status,
      deadline: project.deadline,
      budget: project.budget
    });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingProject) {
        const updated = await update_project(editingProject.id, form);
        setProjects(prev => prev.map(p => p.id === editingProject.id ? updated : p));
        setToast('Project updated successfully');
      } else {
        const created = await create_project(form);
        setProjects(prev => [created, ...prev]);
        setToast('Project created successfully');
      }
      setShowModal(false);
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleDelete = async (project: ProjectResponse) => {
    if (window.confirm(`Are you sure you want to delete "${project.name}"?`)) {
      try {
        await delete_project(project.id);
        setProjects(prev => prev.filter(p => p.id !== project.id));
        setToast('Project deleted successfully');
      } catch (err) {
        setToast((err as Error).message);
      }
    }
  };

  const updateFilters = (newFilters: Partial<ProjectListParams>) => {
    setFilters(prev => ({ ...prev, ...newFilters }));
  };

  const columns: Column<ProjectResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'owner_name', header: 'Owner' },
    {
      key: 'status',
      header: 'Status',
      render: (value) => (
        <span className={`pill pill-${value}`}>{String(value)}</span>
      )
    },
    {
      key: 'deadline',
      header: 'Deadline',
      render: (value) => value ? String(value) : 'No deadline'
    },
    {
      key: 'budget',
      header: 'Budget',
      render: (value) => value ? `$${Number(value).toLocaleString()}` : 'No budget'
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions-cell">
          <button className="btn btn-secondary btn-icon" onClick={() => handleEdit(row)}>
            ✏️
          </button>
          <button className="btn btn-danger btn-icon" onClick={() => handleDelete(row)}>
            🗑️
          </button>
        </div>
      )
    }
  ];

  if (loading) {
    return <div className="loading">Loading projects...</div>;
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Projects</h1>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <button className="btn btn-secondary btn-icon" onClick={() => loadData(filters)}>
            ↻
          </button>
          <button className="btn btn-primary" onClick={handleCreate}>
            + Add Project
          </button>
        </div>
      </div>

      {error && <div className="error">Error: {error}</div>}

      <div className="filters">
        <div className="form-group">
          <label className="form-label">Search</label>
          <input
            type="text"
            className="form-input"
            placeholder="Search projects..."
            value={filters.search || ''}
            onChange={(e) => updateFilters({ search: e.target.value || undefined })}
          />
        </div>

        <div className="form-group">
          <label className="form-label">Status</label>
          <select
            className="form-select"
            value={filters.status || ''}
            onChange={(e) => updateFilters({ status: e.target.value as any || undefined })}
          >
            <option value="">All statuses</option>
            {PROJECT_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label className="form-label">Owner</label>
          <select
            className="form-select"
            value={filters.owner || ''}
            onChange={(e) => updateFilters({ owner: e.target.value || undefined })}
          >
            <option value="">All owners</option>
            {users.map(user => (
              <option key={user.id} value={user.id}>{user.name}</option>
            ))}
          </select>
        </div>
      </div>

      <DataTable data={projects} columns={columns} />

      {showModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">
                {editingProject ? 'Edit Project' : 'Create Project'}
              </h2>
              <button className="btn btn-secondary btn-icon" onClick={() => setShowModal(false)}>
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className="modal-form">
              <div className="form-group">
                <label className="form-label">Name *</label>
                <input
                  type="text"
                  className="form-input"
                  required
                  value={form.name}
                  onChange={(e) => setForm(prev => ({ ...prev, name: e.target.value }))}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Description *</label>
                <textarea
                  className="form-textarea"
                  required
                  value={form.description}
                  onChange={(e) => setForm(prev => ({ ...prev, description: e.target.value }))}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Owner *</label>
                <select
                  className="form-select"
                  required
                  value={form.owner_id}
                  onChange={(e) => setForm(prev => ({ ...prev, owner_id: e.target.value }))}
                >
                  <option value="">Select owner</option>
                  {users.map(user => (
                    <option key={user.id} value={user.id}>{user.name}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Status</label>
                <select
                  className="form-select"
                  value={form.status}
                  onChange={(e) => setForm(prev => ({ ...prev, status: e.target.value as any }))}
                >
                  {PROJECT_STATUS_OPTIONS.map(status => (
                    <option key={status} value={status}>{status}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Deadline</label>
                <input
                  type="date"
                  className="form-input"
                  value={form.deadline || ''}
                  onChange={(e) => setForm(prev => ({ ...prev, deadline: e.target.value || null }))}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Budget</label>
                <input
                  type="number"
                  className="form-input"
                  min="0"
                  step="0.01"
                  value={form.budget || ''}
                  onChange={(e) => setForm(prev => ({ ...prev, budget: Number(e.target.value) || null }))}
                />
              </div>

              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingProject ? 'Update' : 'Create'}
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

export default ProjectsPage;