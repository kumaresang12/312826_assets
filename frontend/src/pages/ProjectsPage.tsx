import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { list_projects, create_project, update_project, delete_project, get_project, list_project_tasks } from '../api-client';
import type { Project, ProjectCreate, ProjectUpdate, ProjectListParams, Task } from '../types';
import { PROJECT_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
function formatDate(dateStr: string | null): string {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}
function getStatusPillClass(status: string): string {
  switch (status) {
    case 'active': return 'pill pill-green';
    case 'on_hold': return 'pill pill-yellow';
    case 'completed': return 'pill pill-blue';
    case 'archived': return 'pill pill-gray';
    default: return 'pill pill-gray';
  }
}
export default function ProjectsPage() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [filters, setFilters] = useState<ProjectListParams>({ page: 1, page_size: 20 });
  const [searchInput, setSearchInput] = useState('');
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [form, setForm] = useState<ProjectCreate>({ name: '', status: 'active', description: null, due_date: null });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [detailProject, setDetailProject] = useState<Project | null>(null);
  const [detailTasks, setDetailTasks] = useState<Task[]>([]);
  const [detailLoading, setDetailLoading] = useState(false);
  const loadProjects = async (params: ProjectListParams) => {
    setLoading(true);
    try {
      const res = await list_projects(params);
      setProjects(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  const loadDetail = async (projectId: string) => {
    setDetailLoading(true);
    try {
      const [proj, tasks] = await Promise.all([get_project(projectId), list_project_tasks(projectId)]);
      setDetailProject(proj);
      setDetailTasks(tasks);
    } catch (e) {
      showToast((e as Error).message, 'error');
      navigate('/projects');
    } finally {
      setDetailLoading(false);
    }
  };
  useEffect(() => {
    if (id) {
      loadDetail(id);
    } else {
      setDetailProject(null);
      loadProjects(filters);
    }
  }, [id, filters]);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const handleSearchChange = (value: string) => {
    setSearchInput(value);
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setFilters((prev) => ({ ...prev, search: value || undefined, page: 1 }));
    }, 300);
    setDebounceTimer(timer);
  };
  const handleFilterChange = (key: keyof ProjectListParams, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value || undefined, page: 1 }));
  };
  const handlePageChange = (newPage: number) => {
    setFilters((prev) => ({ ...prev, page: newPage }));
  };
  const openCreateModal = () => {
    setEditingProject(null);
    setForm({ name: '', status: 'active', description: null, due_date: null });
    setModalOpen(true);
  };
  const openEditModal = (project: Project, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setEditingProject(project);
    setForm({
      name: project.name,
      status: project.status,
      description: project.description,
      due_date: project.due_date,
    });
    setModalOpen(true);
  };
  const closeModal = () => {
    setModalOpen(false);
    setEditingProject(null);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingProject) {
        const updateData: ProjectUpdate = { ...form };
        await update_project(editingProject.id, updateData);
        showToast('Project updated successfully', 'success');
        if (id) loadDetail(id);
      } else {
        await create_project(form);
        showToast('Project created successfully', 'success');
      }
      closeModal();
      if (!id) loadProjects(filters);
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (project: Project, e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (!window.confirm(`Are you sure you want to delete "${project.name}"?`)) return;
    try {
      await delete_project(project.id);
      showToast('Project deleted successfully', 'success');
      if (id) navigate('/projects');
      else loadProjects(filters);
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };
  const columns: Column<Project>[] = [
    { key: 'name', header: 'Name' },
    {
      key: 'status',
      header: 'Status',
      render: (val) => <span className={getStatusPillClass(val as string)}>{(val as string).replace('_', ' ')}</span>,
    },
    { key: 'task_count', header: 'Tasks', render: (val) => String(val ?? 0) },
    { key: 'due_date', header: 'Due Date', render: (val) => formatDate(val as string | null) },
    { key: 'created_at', header: 'Created', render: (val) => formatDate(val as string) },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions-cell" onClick={(e) => e.stopPropagation()}>
          <button className="action-btn" onClick={(e) => openEditModal(row, e)} title="Edit">✏️</button>
          <button className="action-btn danger" onClick={(e) => handleDelete(row, e)} title="Delete">🗑️</button>
        </div>
      ),
    },
  ];
  if (id && detailProject) {
    return (
      <div className="detail-page">
        {detailLoading ? (
          <div className="loading-skeleton" style={{ height: 200 }} />
        ) : (
          <>
            <div className="detail-header">
              <div>
                <h1 className="detail-title">{detailProject.name}</h1>
                <div className="detail-meta">Created {formatDate(detailProject.created_at)}</div>
              </div>
              <div className="detail-actions">
                <button className="btn btn-secondary" onClick={() => navigate('/projects')}>← Back</button>
                <button className="btn btn-primary" onClick={() => openEditModal(detailProject)}>Edit</button>
                <button className="btn btn-danger" onClick={() => handleDelete(detailProject)}>Delete</button>
              </div>
            </div>
            <div className="card">
              <div className="card-body">
                <div className="detail-grid">
                  <div className="detail-field">
                    <div className="detail-label">Status</div>
                    <div className="detail-value">
                      <span className={getStatusPillClass(detailProject.status)}>{detailProject.status.replace('_', ' ')}</span>
                    </div>
                  </div>
                  <div className="detail-field">
                    <div className="detail-label">Due Date</div>
                    <div className="detail-value">{formatDate(detailProject.due_date)}</div>
                  </div>
                  <div className="detail-field">
                    <div className="detail-label">Task Count</div>
                    <div className="detail-value">{detailProject.task_count ?? 0}</div>
                  </div>
                  <div className="detail-field">
                    <div className="detail-label">Last Updated</div>
                    <div className="detail-value">{formatDate(detailProject.updated_at)}</div>
                  </div>
                </div>
                {detailProject.description && (
                  <div className="detail-field" style={{ marginTop: '1.5rem' }}>
                    <div className="detail-label">Description</div>
                    <div className="detail-value">{detailProject.description}</div>
                  </div>
                )}
              </div>
            </div>
            <div className="task-list-section">
              <h3 className="task-list-header">Project Tasks ({detailTasks.length})</h3>
              <div className="card">
                {detailTasks.length === 0 ? (
                  <div className="empty-state">
                    <div className="empty-text">No tasks in this project</div>
                  </div>
                ) : (
                  <ul className="recent-list" style={{ padding: '0.5rem 1.5rem' }}>
                    {detailTasks.map((task) => (
                      <li key={task.id} className="recent-item" onClick={() => navigate(`/tasks/${task.id}`)}>
                        <div>
                          <div className="recent-title">{task.title}</div>
                          <div className="recent-meta">
                            <span className={`pill ${task.status === 'done' ? 'pill-green' : task.status === 'in_progress' ? 'pill-blue' : task.status === 'review' ? 'pill-yellow' : 'pill-gray'}`}>
                              {task.status.replace('_', ' ')}
                            </span>
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </>
        )}
        {modalOpen && (
          <div className="modal-overlay" onClick={closeModal}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h2 className="modal-title">Edit Project</h2>
                <button className="modal-close" onClick={closeModal}>×</button>
              </div>
              <form onSubmit={handleSubmit}>
                <div className="modal-body">
                  <div className="form-group">
                    <label className="form-label required">Name</label>
                    <input className="form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Description</label>
                    <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value || null })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Status</label>
                    <select className="form-select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as ProjectCreate['status'] })}>
                      {PROJECT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Due Date</label>
                    <input type="date" className="form-input" value={form.due_date || ''} onChange={(e) => setForm({ ...form, due_date: e.target.value || null })} />
                  </div>
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn btn-secondary" onClick={closeModal}>Cancel</button>
                  <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving…' : 'Save'}</button>
                </div>
              </form>
            </div>
          </div>
        )}
        {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
      </div>
    );
  }
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Projects</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ New Project</button>
      </div>
      <div className="filters-bar">
        <input
          type="text"
          className="filter-input"
          placeholder="Search projects..."
          value={searchInput}
          onChange={(e) => handleSearchChange(e.target.value)}
        />
        <select
          className="filter-select"
          value={filters.status || ''}
          onChange={(e) => handleFilterChange('status', e.target.value)}
        >
          <option value="">All Statuses</option>
          {PROJECT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
      </div>
      <div className="card">
        <DataTable
          data={projects}
          columns={columns}
          loading={loading}
          onRowClick={(row) => navigate(`/projects/${row.id}`)}
          emptyMessage="No projects found"
        />
        {totalPages > 1 && (
          <div className="pagination">
            <div className="pagination-info">
              Showing {projects.length} of {total} projects
            </div>
            <div className="pagination-buttons">
              <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => handlePageChange(page - 1)}>Previous</button>
              <span style={{ padding: '0 1rem', alignSelf: 'center' }}>Page {page} of {totalPages}</span>
              <button className="btn btn-secondary btn-sm" disabled={page === totalPages} onClick={() => handlePageChange(page + 1)}>Next</button>
            </div>
          </div>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingProject ? 'Edit Project' : 'Create Project'}</h2>
              <button className="modal-close" onClick={closeModal}>×</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Name</label>
                  <input className="form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value || null })} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Status</label>
                  <select className="form-select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as ProjectCreate['status'] })}>
                    {PROJECT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Due Date</label>
                  <input type="date" className="form-input" value={form.due_date || ''} onChange={(e) => setForm({ ...form, due_date: e.target.value || null })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={closeModal}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving…' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}