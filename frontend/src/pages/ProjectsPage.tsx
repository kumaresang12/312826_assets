import { useState, useEffect } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { list_projects, create_project, update_project, delete_project, get_project, list_project_tasks, create_task } from '../api-client';
import type { Project, ProjectCreate, ProjectUpdate, Task, TaskCreate, ProjectStatus, ProjectListParams } from '../types';
import { PROJECT_STATUS_OPTIONS, TASK_STATUS_OPTIONS, TASK_PRIORITY_OPTIONS } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
export default function ProjectsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  if (id) {
    return <ProjectDetailView id={id} />;
  }
  return <ProjectListView initialStatus={searchParams.get('status') as ProjectStatus | null} />;
}
function ProjectListView({ initialStatus }: { initialStatus: ProjectStatus | null }) {
  const navigate = useNavigate();
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ProjectListParams>({ status: initialStatus || undefined, page: 1, page_size: 20 });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [showModal, setShowModal] = useState(false);
  const [editProject, setEditProject] = useState<Project | null>(null);
  const [form, setForm] = useState<ProjectCreate>({ name: '', status: 'active' });
  const [saving, setSaving] = useState(false);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    loadProjects();
  }, [filters]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const loadProjects = async () => {
    setLoading(true);
    try {
      const res = await list_projects(filters);
      setProjects(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const handleSearch = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    setSearchDebounce(setTimeout(() => {
      setFilters((f) => ({ ...f, search: value || undefined, page: 1 }));
    }, 300));
  };
  const handleCreate = async () => {
    setSaving(true);
    try {
      await create_project(form);
      setShowModal(false);
      setForm({ name: '', status: 'active' });
      setToast('Project created');
      loadProjects();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleUpdate = async () => {
    if (!editProject) return;
    setSaving(true);
    try {
      const updateData: ProjectUpdate = { name: form.name, description: form.description, status: form.status, due_date: form.due_date };
      await update_project(editProject.id, updateData);
      setEditProject(null);
      setForm({ name: '', status: 'active' });
      setToast('Project updated');
      loadProjects();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (project: Project) => {
    if (!window.confirm(`Delete project "${project.name}"?`)) return;
    try {
      await delete_project(project.id);
      setToast('Project deleted');
      loadProjects();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openEdit = (project: Project) => {
    setEditProject(project);
    setForm({ name: project.name, description: project.description || '', status: project.status, due_date: project.due_date || '' });
  };
  const getStatusPill = (status: ProjectStatus) => {
    const classes: Record<ProjectStatus, string> = { active: 'pill-green', completed: 'pill-blue', on_hold: 'pill-yellow', archived: 'pill-gray' };
    return <span className={`pill ${classes[status]}`}>{status.replace('_', ' ')}</span>;
  };
  const columns: Column<Project>[] = [
    { key: 'name', header: 'Name' },
    { key: 'status', header: 'Status', render: (v) => getStatusPill(v as ProjectStatus) },
    { key: 'due_date', header: 'Due Date', render: (v) => (v ? new Date(v as string).toLocaleDateString() : '-') },
    { key: 'task_count', header: 'Tasks', render: (_, row) => `${row.completed_task_count}/${row.task_count}` },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions" onClick={(e) => e.stopPropagation()}>
        <button className="icon-btn" onClick={() => openEdit(row)} title="Edit">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
        </button>
        <button className="icon-btn" onClick={() => handleDelete(row)} title="Delete">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/></svg>
        </button>
      </div>
    )},
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Projects</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ New Project</button>
      </div>
      {error && <div className="error">{error}</div>}
      <div className="filters">
        <input type="text" className="input input-search" placeholder="Search projects..." onChange={(e) => handleSearch(e.target.value)} />
        <select className="select" value={filters.status || ''} onChange={(e) => setFilters((f) => ({ ...f, status: (e.target.value || undefined) as ProjectStatus | undefined, page: 1 }))}>
          <option value="">All Statuses</option>
          {PROJECT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
      </div>
      <DataTable data={projects} columns={columns} onRowClick={(row) => navigate(`/projects/${row.id}`)} loading={loading} />
      {!loading && projects.length > 0 && (
        <div className="pagination">
          <span className="pagination-info">Showing {projects.length} of {total} projects</span>
          <div className="pagination-buttons">
            <button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => setFilters((f) => ({ ...f, page: (f.page || 1) - 1 }))}>Previous</button>
            <button className="btn btn-secondary btn-sm" disabled={filters.page === totalPages} onClick={() => setFilters((f) => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
          </div>
        </div>
      )}
      {(showModal || editProject) && (
        <div className="modal-overlay" onClick={() => { setShowModal(false); setEditProject(null); }}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editProject ? 'Edit Project' : 'New Project'}</h2>
              <button className="modal-close" onClick={() => { setShowModal(false); setEditProject(null); }}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name <span className="form-required">*</span></label>
                <input type="text" className="input form-input" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="input form-input form-textarea" value={form.description || ''} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="select form-input" value={form.status} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as ProjectStatus }))}>
                  {PROJECT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Due Date</label>
                <input type="date" className="input form-input" value={form.due_date || ''} onChange={(e) => setForm((f) => ({ ...f, due_date: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => { setShowModal(false); setEditProject(null); }}>Cancel</button>
              <button className="btn btn-primary" disabled={saving || !form.name} onClick={editProject ? handleUpdate : handleCreate}>
                {saving ? 'Saving...' : (editProject ? 'Update' : 'Create')}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
function ProjectDetailView({ id }: { id: string }) {
  const navigate = useNavigate();
  const [project, setProject] = useState<Project | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [form, setForm] = useState<ProjectCreate>({ name: '', status: 'active' });
  const [taskForm, setTaskForm] = useState<TaskCreate>({ title: '', status: 'todo', priority: 'medium', project_id: id });
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    loadData();
  }, [id]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const loadData = async () => {
    setLoading(true);
    try {
      const [proj, projTasks] = await Promise.all([get_project(id), list_project_tasks(id)]);
      setProject(proj);
      setTasks(projTasks);
      setForm({ name: proj.name, description: proj.description || '', status: proj.status, due_date: proj.due_date || '' });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const handleUpdate = async () => {
    setSaving(true);
    try {
      const updateData: ProjectUpdate = { name: form.name, description: form.description, status: form.status, due_date: form.due_date };
      await update_project(id, updateData);
      setShowEditModal(false);
      setToast('Project updated');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async () => {
    if (!window.confirm('Delete this project?')) return;
    try {
      await delete_project(id);
      navigate('/projects');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleCreateTask = async () => {
    setSaving(true);
    try {
      await create_task(taskForm);
      setShowTaskModal(false);
      setTaskForm({ title: '', status: 'todo', priority: 'medium', project_id: id });
      setToast('Task created');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const getStatusPill = (status: string) => {
    const classes: Record<string, string> = { active: 'pill-green', completed: 'pill-blue', on_hold: 'pill-yellow', archived: 'pill-gray', todo: 'pill-gray', in_progress: 'pill-blue', cancelled: 'pill-red' };
    return <span className={`pill ${classes[status] || 'pill-gray'}`}>{status.replace('_', ' ')}</span>;
  };
  const getPriorityPill = (priority: string) => {
    const classes: Record<string, string> = { low: 'pill-gray', medium: 'pill-yellow', high: 'pill-orange', urgent: 'pill-red' };
    return <span className={`pill ${classes[priority] || 'pill-gray'}`}>{priority}</span>;
  };
  if (loading) {
    return (
      <div>
        <div className="skeleton" style={{ height: '2rem', width: '200px', marginBottom: '1.5rem' }} />
        <div className="card" style={{ padding: '1.5rem' }}>
          <div className="skeleton" style={{ height: '1rem', width: '100%', marginBottom: '1rem' }} />
          <div className="skeleton" style={{ height: '1rem', width: '60%' }} />
        </div>
      </div>
    );
  }
  if (error || !project) {
    return (
      <div>
        <button className="btn btn-secondary" onClick={() => navigate('/projects')}>← Back</button>
        <div className="error" style={{ marginTop: '1rem' }}>{error || 'Project not found'}</div>
      </div>
    );
  }
  return (
    <div>
      <button className="btn btn-secondary" onClick={() => navigate('/projects')} style={{ marginBottom: '1rem' }}>← Back to Projects</button>
      <div className="card" style={{ padding: '1.5rem', marginBottom: '1.5rem' }}>
        <div className="detail-header">
          <div>
            <h1 className="detail-title">{project.name}</h1>
            <div style={{ marginTop: '0.5rem' }}>{getStatusPill(project.status)}</div>
          </div>
          <div className="detail-actions">
            <button className="btn btn-secondary" onClick={() => setShowEditModal(true)}>Edit</button>
            <button className="btn btn-danger" onClick={handleDelete}>Delete</button>
          </div>
        </div>
        <div className="detail-grid" style={{ marginTop: '1.5rem' }}>
          <div className="detail-field">
            <div className="detail-label">Description</div>
            <div className="detail-value">{project.description || '-'}</div>
          </div>
          <div className="detail-field">
            <div className="detail-label">Due Date</div>
            <div className="detail-value">{project.due_date ? new Date(project.due_date).toLocaleDateString() : '-'}</div>
          </div>
          <div className="detail-field">
            <div className="detail-label">Tasks Progress</div>
            <div className="detail-value">{project.completed_task_count} / {project.task_count} completed</div>
          </div>
          <div className="detail-field">
            <div className="detail-label">Created</div>
            <div className="detail-value">{new Date(project.created_at).toLocaleString()}</div>
          </div>
        </div>
      </div>
      <div className="card" style={{ padding: '1.5rem' }}>
        <div className="task-list-header">
          <h2 className="task-list-title">Tasks ({tasks.length})</h2>
          <button className="btn btn-primary btn-sm" onClick={() => setShowTaskModal(true)}>+ Add Task</button>
        </div>
        {tasks.length === 0 ? (
          <div className="empty-state">
            <p className="empty-state-text">No tasks in this project</p>
            <button className="btn btn-primary" onClick={() => setShowTaskModal(true)}>Create First Task</button>
          </div>
        ) : (
          <div>
            {tasks.map((task) => (
              <div key={task.id} className="task-item" onClick={() => navigate(`/tasks/${task.id}`)}>
                <div>
                  <div className="task-item-title">{task.title}</div>
                  {task.due_date && <div style={{ fontSize: '0.8125rem', color: task.is_overdue ? 'var(--color-danger)' : 'var(--color-text-muted)' }}>{new Date(task.due_date).toLocaleDateString()}</div>}
                </div>
                <div className="task-item-meta">
                  {getStatusPill(task.status)}
                  {getPriorityPill(task.priority)}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Project</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name <span className="form-required">*</span></label>
                <input type="text" className="input form-input" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="input form-input form-textarea" value={form.description || ''} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="select form-input" value={form.status} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as ProjectCreate['status'] }))}>
                  {PROJECT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Due Date</label>
                <input type="date" className="input form-input" value={form.due_date || ''} onChange={(e) => setForm((f) => ({ ...f, due_date: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" disabled={saving || !form.name} onClick={handleUpdate}>{saving ? 'Saving...' : 'Update'}</button>
            </div>
          </div>
        </div>
      )}
      {showTaskModal && (
        <div className="modal-overlay" onClick={() => setShowTaskModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add Task to Project</h2>
              <button className="modal-close" onClick={() => setShowTaskModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Title <span className="form-required">*</span></label>
                <input type="text" className="input form-input" value={taskForm.title} onChange={(e) => setTaskForm((f) => ({ ...f, title: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="input form-input form-textarea" value={taskForm.description || ''} onChange={(e) => setTaskForm((f) => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="select form-input" value={taskForm.status} onChange={(e) => setTaskForm((f) => ({ ...f, status: e.target.value as TaskCreate['status'] }))}>
                  {TASK_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Priority</label>
                <select className="select form-input" value={taskForm.priority} onChange={(e) => setTaskForm((f) => ({ ...f, priority: e.target.value as TaskCreate['priority'] }))}>
                  {TASK_PRIORITY_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Due Date</label>
                <input type="date" className="input form-input" value={taskForm.due_date || ''} onChange={(e) => setTaskForm((f) => ({ ...f, due_date: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowTaskModal(false)}>Cancel</button>
              <button className="btn btn-primary" disabled={saving || !taskForm.title} onClick={handleCreateTask}>{saving ? 'Creating...' : 'Create Task'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}