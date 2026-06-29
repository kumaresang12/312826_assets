import { useEffect, useState, useCallback } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { get_projects, get_project, get_tasks, create_project, update_project, delete_project, create_task } from '../api-client';
import type { ProjectResponse, ProjectListParams, ProjectCreateRequest, ProjectUpdateRequest, ProjectStatus, TaskResponse, TaskCreateRequest, TaskStatus, TaskPriority } from '../types';
import { PROJECT_STATUS_OPTIONS, TASK_STATUS_OPTIONS, TASK_PRIORITY_OPTIONS } from '../types';

export default function ProjectsPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<ProjectStatus | ''>((searchParams.get('status') as ProjectStatus) || '');
  const [showModal, setShowModal] = useState(false);
  const [editProject, setEditProject] = useState<ProjectResponse | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [detailProject, setDetailProject] = useState<ProjectResponse | null>(null);
  const [detailTasks, setDetailTasks] = useState<TaskResponse[]>([]);
  const [detailLoading, setDetailLoading] = useState(false);
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [formData, setFormData] = useState<ProjectCreateRequest>({ name: '', description: '', status: 'active', due_date: null });
  const [taskFormData, setTaskFormData] = useState<TaskCreateRequest>({ title: '', description: '', project_id: '', status: 'todo', priority: 'medium', due_date: null });
  const [saving, setSaving] = useState(false);

  const loadProjects = useCallback(async (params: ProjectListParams) => {
    setLoading(true);
    try {
      const data = await get_projects(params);
      setProjects(data.items);
      setTotal(data.total);
      setPage(data.page);
      setTotalPages(data.total_pages);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  }, []);

  const loadDetail = useCallback(async (projectId: string) => {
    setDetailLoading(true);
    try {
      const [proj, tasks] = await Promise.all([
        get_project(projectId),
        get_tasks({ project_id: projectId, page_size: 100 })
      ]);
      setDetailProject(proj);
      setDetailTasks(tasks.items);
    } catch (e) {
      showToast((e as Error).message, 'error');
      navigate('/projects');
    } finally {
      setDetailLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    if (id) {
      loadDetail(id);
    } else {
      loadProjects({ search, status: statusFilter || undefined, page });
    }
  }, [id, search, statusFilter, page, loadProjects, loadDetail]);

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const handleSearchChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const timeout = setTimeout(() => {
      setSearch(value);
      setPage(1);
    }, 300);
    setDebounce(timeout);
  };

  const handleStatusChange = (value: ProjectStatus | '') => {
    setStatusFilter(value);
    setPage(1);
  };

  const openCreateModal = () => {
    setEditProject(null);
    setFormData({ name: '', description: '', status: 'active', due_date: null });
    setShowModal(true);
  };

  const openEditModal = (project: ProjectResponse) => {
    setEditProject(project);
    setFormData({
      name: project.name,
      description: project.description || '',
      status: project.status,
      due_date: project.due_date
    });
    setShowModal(true);
  };

  const handleSaveProject = async () => {
    if (!formData.name.trim()) {
      showToast('Name is required', 'error');
      return;
    }
    setSaving(true);
    try {
      if (editProject) {
        const updated = await update_project(editProject.id, formData as ProjectUpdateRequest);
        setProjects(prev => prev.map(p => p.id === updated.id ? updated : p));
        if (detailProject?.id === updated.id) setDetailProject(updated);
        showToast('Project updated', 'success');
      } else {
        await create_project(formData);
        loadProjects({ search, status: statusFilter || undefined, page: 1 });
        showToast('Project created', 'success');
      }
      setShowModal(false);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (project: ProjectResponse) => {
    if (!window.confirm('Delete this project and all its tasks?')) return;
    try {
      await delete_project(project.id);
      setProjects(prev => prev.filter(p => p.id !== project.id));
      if (id === project.id) navigate('/projects');
      showToast('Project deleted', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };

  const openTaskModal = () => {
    setTaskFormData({ title: '', description: '', project_id: detailProject?.id || '', status: 'todo', priority: 'medium', due_date: null });
    setShowTaskModal(true);
  };

  const handleSaveTask = async () => {
    if (!taskFormData.title.trim()) {
      showToast('Title is required', 'error');
      return;
    }
    setSaving(true);
    try {
      await create_task(taskFormData);
      if (detailProject) loadDetail(detailProject.id);
      setShowTaskModal(false);
      showToast('Task created', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const formatDate = (date: string | null) => date ? new Date(date).toLocaleDateString() : '-';

  const columns: Column<ProjectResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill pill-${v}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'task_count', header: 'Tasks', render: (_, row) => `${row.completed_task_count}/${row.task_count}` },
    { key: 'due_date', header: 'Due Date', render: (v) => formatDate(v as string | null) },
    { key: 'created_at', header: 'Created', render: (v) => formatDate(v as string) },
    {
      key: 'id', header: 'Actions', render: (_, row) => (
        <div className="actions-cell" onClick={e => e.stopPropagation()}>
          <button className="icon-btn" onClick={() => openEditModal(row)} title="Edit">✏️</button>
          <button className="icon-btn danger" onClick={() => handleDelete(row)} title="Delete">🗑️</button>
        </div>
      )
    }
  ];

  if (id) {
    if (detailLoading) {
      return (
        <div>
          <div className="page-header"><h1 className="page-title">Loading...</h1></div>
          <div className="loading-skeleton" style={{ height: '200px' }} />
        </div>
      );
    }
    if (!detailProject) return null;
    return (
      <div>
        <div className="detail-header">
          <div>
            <h1 className="detail-title">{detailProject.name}</h1>
            <div className="detail-meta">
              <span className={`pill pill-${detailProject.status}`}>{detailProject.status.replace('_', ' ')}</span>
              <span>Created: {formatDate(detailProject.created_at)}</span>
              {detailProject.due_date && <span>Due: {formatDate(detailProject.due_date)}</span>}
            </div>
          </div>
          <div className="detail-actions">
            <button className="btn btn-secondary" onClick={() => navigate('/projects')}>← Back</button>
            <button className="btn btn-primary" onClick={() => openEditModal(detailProject)}>Edit</button>
          </div>
        </div>
        {detailProject.description && (
          <div className="card" style={{ padding: '1rem', marginBottom: '1.5rem' }}>
            <p>{detailProject.description}</p>
          </div>
        )}
        <div className="detail-grid">
          <div className="detail-field">
            <div className="detail-field-label">Total Tasks</div>
            <div className="detail-field-value">{detailProject.task_count}</div>
          </div>
          <div className="detail-field">
            <div className="detail-field-label">Completed Tasks</div>
            <div className="detail-field-value">{detailProject.completed_task_count}</div>
          </div>
          <div className="detail-field">
            <div className="detail-field-label">Progress</div>
            <div className="detail-field-value">
              {detailProject.task_count > 0 ? Math.round((detailProject.completed_task_count / detailProject.task_count) * 100) : 0}%
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <h2 className="section-title">Tasks</h2>
          <button className="btn btn-primary" onClick={openTaskModal}>+ Add Task</button>
        </div>
        {detailTasks.length === 0 ? (
          <div className="card"><div className="empty-state"><div className="empty-state-title">No tasks yet</div></div></div>
        ) : (
          <div className="card">
            <div className="table-container">
              <table>
                <thead>
                  <tr><th>Title</th><th>Status</th><th>Priority</th><th>Due Date</th></tr>
                </thead>
                <tbody>
                  {detailTasks.map(task => (
                    <tr key={task.id} onClick={() => navigate('/tasks')} style={{ cursor: 'pointer' }}>
                      <td>
                        {task.title}
                        {task.is_overdue && <span className="pill pill-overdue" style={{ marginLeft: '0.5rem' }}>Overdue</span>}
                      </td>
                      <td><span className={`pill pill-${task.status}`}>{task.status.replace('_', ' ')}</span></td>
                      <td><span className={`pill pill-${task.priority}`}>{task.priority}</span></td>
                      <td>{formatDate(task.due_date)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
        {showModal && (
          <div className="modal-overlay" onClick={() => setShowModal(false)}>
            <div className="modal" onClick={e => e.stopPropagation()}>
              <div className="modal-header">
                <h2 className="modal-title">Edit Project</h2>
                <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
              </div>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Name</label>
                  <input className="form-input" value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={formData.description || ''} onChange={e => setFormData({ ...formData, description: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={formData.status} onChange={e => setFormData({ ...formData, status: e.target.value as ProjectStatus })}>
                    {PROJECT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Due Date</label>
                  <input type="date" className="form-input" value={formData.due_date || ''} onChange={e => setFormData({ ...formData, due_date: e.target.value || null })} />
                </div>
              </div>
              <div className="modal-footer">
                <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button className="btn btn-primary" onClick={handleSaveProject} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
              </div>
            </div>
          </div>
        )}
        {showTaskModal && (
          <div className="modal-overlay" onClick={() => setShowTaskModal(false)}>
            <div className="modal" onClick={e => e.stopPropagation()}>
              <div className="modal-header">
                <h2 className="modal-title">Add Task</h2>
                <button className="modal-close" onClick={() => setShowTaskModal(false)}>&times;</button>
              </div>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Title</label>
                  <input className="form-input" value={taskFormData.title} onChange={e => setTaskFormData({ ...taskFormData, title: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={taskFormData.description || ''} onChange={e => setTaskFormData({ ...taskFormData, description: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={taskFormData.status} onChange={e => setTaskFormData({ ...taskFormData, status: e.target.value as TaskStatus })}>
                    {TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Priority</label>
                  <select className="form-select" value={taskFormData.priority} onChange={e => setTaskFormData({ ...taskFormData, priority: e.target.value as TaskPriority })}>
                    {TASK_PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Due Date</label>
                  <input type="date" className="form-input" value={taskFormData.due_date || ''} onChange={e => setTaskFormData({ ...taskFormData, due_date: e.target.value || null })} />
                </div>
              </div>
              <div className="modal-footer">
                <button className="btn btn-secondary" onClick={() => setShowTaskModal(false)}>Cancel</button>
                <button className="btn btn-primary" onClick={handleSaveTask} disabled={saving}>{saving ? 'Saving...' : 'Create'}</button>
              </div>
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
        <input className="filter-input" placeholder="Search projects..." defaultValue={search} onChange={e => handleSearchChange(e.target.value)} />
        <select className="filter-select" value={statusFilter} onChange={e => handleStatusChange(e.target.value as ProjectStatus | '')}>
          <option value="">All Statuses</option>
          {PROJECT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
      </div>
      <DataTable
        data={projects}
        columns={columns}
        loading={loading}
        onRowClick={row => navigate(`/projects/${row.id}`)}
        emptyMessage="No projects found"
      />
      {totalPages > 1 && (
        <div className="pagination">
          <span className="pagination-info">Showing {projects.length} of {total} projects</span>
          <div className="pagination-btns">
            <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Previous</button>
            <span style={{ padding: '0.5rem' }}>Page {page} of {totalPages}</span>
            <button className="btn btn-secondary btn-sm" disabled={page === totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
          </div>
        </div>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editProject ? 'Edit Project' : 'New Project'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={formData.description || ''} onChange={e => setFormData({ ...formData, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={formData.status} onChange={e => setFormData({ ...formData, status: e.target.value as ProjectStatus })}>
                  {PROJECT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Due Date</label>
                <input type="date" className="form-input" value={formData.due_date || ''} onChange={e => setFormData({ ...formData, due_date: e.target.value || null })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSaveProject} disabled={saving}>{saving ? 'Saving...' : editProject ? 'Save' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}