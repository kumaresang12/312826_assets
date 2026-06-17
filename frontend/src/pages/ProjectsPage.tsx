import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_projects, create_project, update_project, delete_project } from '../api-client';
import { ProjectResponse, ProjectCreateRequest, ProjectUpdateRequest, ProjectListParams, ProjectStatus, PROJECT_STATUS_OPTIONS } from '../types';
export default function ProjectsPage() {
  const navigate = useNavigate();
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<ProjectListParams>({
    search: '',
    status: undefined,
    sort_by: 'created_at',
    order: 'desc',
    page: 1,
    page_size: 20,
  });
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<ProjectResponse | null>(null);
  const [form, setForm] = useState<ProjectCreateRequest>({ name: '', status: 'active', color: '#6366f1' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const loadProjects = useCallback(async (params: ProjectListParams) => {
    setLoading(true);
    try {
      const res = await list_projects(params);
      setProjects(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    loadProjects(filters);
  }, [filters, loadProjects]);
  const handleSearchChange = (value: string) => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setFilters(f => ({ ...f, search: value, page: 1 }));
    }, 300);
    setDebounceTimer(timer);
  };
  const openCreateModal = () => {
    setEditingProject(null);
    setForm({ name: '', status: 'active', color: '#6366f1' });
    setModalOpen(true);
  };
  const openEditModal = (project: ProjectResponse, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingProject(project);
    setForm({
      name: project.name,
      description: project.description || '',
      status: project.status,
      color: project.color,
    });
    setModalOpen(true);
  };
  const handleSubmit = async () => {
    if (!form.name.trim()) {
      showToast('Name is required', 'error');
      return;
    }
    setSaving(true);
    try {
      if (editingProject) {
        const updated = await update_project(editingProject.id, form as ProjectUpdateRequest);
        setProjects(projects.map(p => (p.id === updated.id ? updated : p)));
        showToast('Project updated', 'success');
      } else {
        const created = await create_project(form);
        setProjects([created, ...projects]);
        setTotal(t => t + 1);
        showToast('Project created', 'success');
      }
      setModalOpen(false);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (project: ProjectResponse, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!window.confirm('Delete this project? Tasks will be unassigned.')) return;
    try {
      await delete_project(project.id);
      setProjects(projects.filter(p => p.id !== project.id));
      setTotal(t => t - 1);
      showToast('Project deleted', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleProjectClick = (project: ProjectResponse) => {
    navigate(`/tasks?project_id=${project.id}`);
  };
  return (
    <div>
      {toast && (
        <div className="toast-container">
          <div className={`toast toast-${toast.type}`}>{toast.message}</div>
        </div>
      )}
      <div className="page-header">
        <h1 className="page-title">Projects</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ New Project</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input
            type="text"
            className="filter-input"
            placeholder="Search projects..."
            defaultValue={filters.search}
            onChange={e => handleSearchChange(e.target.value)}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="filter-select"
            value={filters.status || ''}
            onChange={e => setFilters(f => ({ ...f, status: (e.target.value as ProjectStatus) || undefined, page: 1 }))}
          >
            <option value="">All Statuses</option>
            {PROJECT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
      </div>
      {loading ? (
        <div className="project-grid">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="card project-card">
              <div className="skeleton" style={{ height: 24, width: '60%', marginBottom: 12 }} />
              <div className="skeleton" style={{ height: 40, marginBottom: 12 }} />
              <div className="skeleton" style={{ height: 20, width: '40%' }} />
            </div>
          ))}
        </div>
      ) : projects.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <div className="empty-icon">📁</div>
            <div className="empty-title">No projects yet</div>
            <div className="empty-text">Create your first project to organize your tasks</div>
            <button className="btn btn-primary" onClick={openCreateModal}>Create your first project</button>
          </div>
        </div>
      ) : (
        <>
          <div className="project-grid">
            {projects.map(project => (
              <div
                key={project.id}
                className="card project-card"
                style={{ borderLeftColor: project.color }}
                onClick={() => handleProjectClick(project)}
              >
                <div className="project-card-header">
                  <h3 className="project-name">{project.name}</h3>
                  <div className="actions-cell">
                    <button className="btn-icon" onClick={e => openEditModal(project, e)} title="Edit">✏️</button>
                    <button className="btn-icon" onClick={e => handleDelete(project, e)} title="Delete">🗑️</button>
                  </div>
                </div>
                {project.description && (
                  <p className="project-description">{project.description}</p>
                )}
                <div className="project-footer">
                  <span className={`pill pill-${project.status}`}>{project.status.replace('_', ' ')}</span>
                  <span className="project-tasks">{project.task_count} tasks</span>
                </div>
              </div>
            ))}
          </div>
          <div className="card" style={{ marginTop: 20 }}>
            <div className="pagination">
              <div className="pagination-info">
                Showing {projects.length} of {total} projects
              </div>
              <div className="pagination-controls">
                <button
                  className="pagination-btn"
                  disabled={filters.page === 1}
                  onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}
                >
                  Previous
                </button>
                <span style={{ padding: '6px 12px' }}>
                  Page {filters.page} of {totalPages}
                </span>
                <button
                  className="pagination-btn"
                  disabled={filters.page === totalPages}
                  onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}
                >
                  Next
                </button>
              </div>
            </div>
          </div>
        </>
      )}
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingProject ? 'Edit Project' : 'New Project'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name <span className="required">*</span></label>
                <input
                  type="text"
                  className="form-input"
                  value={form.name}
                  onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                  placeholder="Project name"
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-textarea"
                  value={form.description || ''}
                  onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                  placeholder="Project description"
                />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-select"
                    value={form.status || 'active'}
                    onChange={e => setForm(f => ({ ...f, status: e.target.value as ProjectStatus }))}
                  >
                    {PROJECT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Color</label>
                  <div className="color-picker-wrapper">
                    <input
                      type="color"
                      value={form.color || '#6366f1'}
                      onChange={e => setForm(f => ({ ...f, color: e.target.value }))}
                      style={{ width: 50, height: 40, border: 'none', cursor: 'pointer' }}
                    />
                    <div className="color-preview" style={{ backgroundColor: form.color || '#6366f1' }} />
                    <input
                      type="text"
                      className="form-input"
                      value={form.color || '#6366f1'}
                      onChange={e => setForm(f => ({ ...f, color: e.target.value }))}
                      style={{ flex: 1 }}
                    />
                  </div>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>
                {saving ? 'Saving...' : editingProject ? 'Update Project' : 'Create Project'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}