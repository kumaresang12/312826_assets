import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_projects, create_project, update_project, delete_project } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import { PROJECT_STATUS_OPTIONS, TARGET_PYTHON_VERSION_OPTIONS } from '../types';
import type { ProjectResponse, ProjectCreate, ProjectUpdate, ProjectListParams, ProjectStatus, TargetPythonVersion } from '../types';
const statusPillClass = (s: ProjectStatus) => {
  switch (s) {
    case 'planning': return 'pill pill-gray';
    case 'in_progress': return 'pill pill-blue';
    case 'completed': return 'pill pill-green';
    case 'on_hold': return 'pill pill-yellow';
    default: return 'pill pill-gray';
  }
};
export default function ProjectsPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ProjectListParams>({
    search: searchParams.get('search') || '',
    status: (searchParams.get('status') as ProjectStatus) || undefined,
    page: 1,
    page_size: 20,
  });
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingProject, setEditingProject] = useState<ProjectResponse | null>(null);
  const [createForm, setCreateForm] = useState<ProjectCreate>({
    name: '',
    description: '',
    java_version: '',
    target_python_version: '3.8',
    estimated_lines_of_code: 1000,
    repository_url: '',
    target_completion_date: '',
  });
  const [editForm, setEditForm] = useState<ProjectUpdate>({
    name: '',
    description: '',
    status: 'planning',
    repository_url: '',
    target_completion_date: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const loadProjects = async (params: ProjectListParams) => {
    setLoading(true);
    try {
      const res = await list_projects(params);
      setProjects(res.items);
      setTotal(res.total);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadProjects(filters);
  }, [filters.status, filters.page]);
  useEffect(() => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => {
      loadProjects(filters);
    }, 300);
    setDebounce(t);
    return () => clearTimeout(t);
  }, [filters.search]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleSearchChange = (value: string) => {
    setFilters((prev) => ({ ...prev, search: value, page: 1 }));
    const params = new URLSearchParams(searchParams);
    if (value) params.set('search', value);
    else params.delete('search');
    setSearchParams(params);
  };
  const handleStatusChange = (value: string) => {
    const status = value as ProjectStatus | '';
    setFilters((prev) => ({ ...prev, status: status || undefined, page: 1 }));
    const params = new URLSearchParams(searchParams);
    if (value) params.set('status', value);
    else params.delete('status');
    setSearchParams(params);
  };
  const handleCreate = async () => {
    setSubmitting(true);
    try {
      const newProject = await create_project({
        ...createForm,
        description: createForm.description || undefined,
        repository_url: createForm.repository_url || undefined,
        target_completion_date: createForm.target_completion_date || undefined,
      });
      setProjects((prev) => [newProject, ...prev]);
      setTotal((prev) => prev + 1);
      setShowCreateModal(false);
      setCreateForm({
        name: '',
        description: '',
        java_version: '',
        target_python_version: '3.8',
        estimated_lines_of_code: 1000,
        repository_url: '',
        target_completion_date: '',
      });
      setToast('Project created successfully');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleEdit = (project: ProjectResponse) => {
    setEditingProject(project);
    setEditForm({
      name: project.name,
      description: project.description || '',
      status: project.status,
      repository_url: project.repository_url || '',
      target_completion_date: project.target_completion_date || '',
    });
    setShowEditModal(true);
  };
  const handleUpdate = async () => {
    if (!editingProject) return;
    setSubmitting(true);
    try {
      const updated = await update_project(editingProject.id, {
        ...editForm,
        description: editForm.description || undefined,
        repository_url: editForm.repository_url || undefined,
        target_completion_date: editForm.target_completion_date || undefined,
      });
      setProjects((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      setShowEditModal(false);
      setEditingProject(null);
      setToast('Project updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (project: ProjectResponse) => {
    if (!window.confirm(`Delete project "${project.name}"? This action cannot be undone.`)) return;
    try {
      await delete_project(project.id);
      setProjects((prev) => prev.filter((p) => p.id !== project.id));
      setTotal((prev) => prev - 1);
      setToast('Project deleted successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const columns: Column<ProjectResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'java_version', header: 'Java' },
    { key: 'target_python_version', header: 'Python' },
    { key: 'estimated_lines_of_code', header: 'LOC', render: (v) => Number(v).toLocaleString() },
    {
      key: 'status',
      header: 'Status',
      render: (v) => <span className={statusPillClass(v as ProjectStatus)}>{String(v).replace('_', ' ')}</span>,
    },
    {
      key: 'completion_percentage',
      header: 'Progress',
      render: (v) => (
        <div style={{ minWidth: 100 }}>
          <div className="progress-bar">
            <div className="progress-fill" style={{ width: `${v}%` }}></div>
          </div>
          <div className="progress-text">{v}%</div>
        </div>
      ),
    },
    { key: 'target_completion_date', header: 'Target Date', render: (v) => (v ? String(v) : '—') },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions" onClick={(e) => e.stopPropagation()}>
          <button className="btn btn-sm btn-secondary" onClick={() => navigate(`/projects/${row.id}`)}>View</button>
          <button className="icon-btn" onClick={() => handleEdit(row)} title="Edit">
            <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
            </svg>
          </button>
          <button className="icon-btn danger" onClick={() => handleDelete(row)} title="Delete">
            <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
          </button>
        </div>
      ),
    },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Projects</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ New Project</button>
      </div>
      <div className="filters">
        <input
          type="text"
          className="search-input"
          placeholder="Search projects..."
          value={filters.search || ''}
          onChange={(e) => handleSearchChange(e.target.value)}
        />
        <select
          className="filter-select"
          value={filters.status || ''}
          onChange={(e) => handleStatusChange(e.target.value)}
        >
          <option value="">All Statuses</option>
          {PROJECT_STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>{s.replace('_', ' ')}</option>
          ))}
        </select>
      </div>
      <div className="card">
        <DataTable
          data={projects}
          columns={columns}
          loading={loading}
          emptyMessage="No migration projects yet. Click +New Project to start."
        />
        {total > 0 && (
          <div className="pagination">
            <div className="pagination-info">
              Showing {projects.length} of {total} projects
            </div>
            <div className="pagination-btns">
              <button
                className="btn btn-sm btn-secondary"
                disabled={filters.page === 1}
                onClick={() => setFilters((prev) => ({ ...prev, page: (prev.page || 1) - 1 }))}
              >
                Previous
              </button>
              <button
                className="btn btn-sm btn-secondary"
                disabled={(filters.page || 1) * (filters.page_size || 20) >= total}
                onClick={() => setFilters((prev) => ({ ...prev, page: (prev.page || 1) + 1 }))}
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">New Project</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name <span className="required">*</span></label>
                <input
                  type="text"
                  className="form-input"
                  value={createForm.name}
                  onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-textarea"
                  value={createForm.description}
                  onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Java Version <span className="required">*</span></label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="e.g., 8, 11, 17"
                  value={createForm.java_version}
                  onChange={(e) => setCreateForm({ ...createForm, java_version: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Target Python Version <span className="required">*</span></label>
                <select
                  className="form-select"
                  value={createForm.target_python_version}
                  onChange={(e) => setCreateForm({ ...createForm, target_python_version: e.target.value as TargetPythonVersion })}
                >
                  {TARGET_PYTHON_VERSION_OPTIONS.map((v) => (
                    <option key={v} value={v}>{v}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Estimated Lines of Code <span className="required">*</span></label>
                <input
                  type="number"
                  className="form-input"
                  min={1}
                  max={100000}
                  value={createForm.estimated_lines_of_code}
                  onChange={(e) => setCreateForm({ ...createForm, estimated_lines_of_code: Number(e.target.value) })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Repository URL</label>
                <input
                  type="text"
                  className="form-input"
                  value={createForm.repository_url}
                  onChange={(e) => setCreateForm({ ...createForm, repository_url: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Target Completion Date</label>
                <input
                  type="date"
                  className="form-input"
                  value={createForm.target_completion_date}
                  onChange={(e) => setCreateForm({ ...createForm, target_completion_date: e.target.value })}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={submitting || !createForm.name || !createForm.java_version}>
                {submitting ? 'Creating...' : 'Create Project'}
              </button>
            </div>
          </div>
        </div>
      )}
      {showEditModal && editingProject && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Project</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name <span className="required">*</span></label>
                <input
                  type="text"
                  className="form-input"
                  value={editForm.name}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-textarea"
                  value={editForm.description}
                  onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select
                  className="form-select"
                  value={editForm.status}
                  onChange={(e) => setEditForm({ ...editForm, status: e.target.value as ProjectStatus })}
                >
                  {PROJECT_STATUS_OPTIONS.map((s) => (
                    <option key={s} value={s}>{s.replace('_', ' ')}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Repository URL</label>
                <input
                  type="text"
                  className="form-input"
                  value={editForm.repository_url}
                  onChange={(e) => setEditForm({ ...editForm, repository_url: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Target Completion Date</label>
                <input
                  type="date"
                  className="form-input"
                  value={editForm.target_completion_date}
                  onChange={(e) => setEditForm({ ...editForm, target_completion_date: e.target.value })}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate} disabled={submitting || !editForm.name}>
                {submitting ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}