import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { list_projects, create_project, update_project, delete_project, get_project, list_tasks, create_task, update_task, delete_task } from '../api-client';
import type { ProjectResponse, ProjectCreate, ProjectUpdate, ProjectListParams, TaskResponse, TaskCreate, TaskUpdate } from '../types';
import { PROJECT_STATUS_OPTIONS, TASK_STATUS_OPTIONS, TASK_PRIORITY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function ProjectsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<ProjectListParams>({ page: 1, page_size: 20 });
  const [totalPages, setTotalPages] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editingProject, setEditingProject] = useState<ProjectResponse | null>(null);
  const [form, setForm] = useState<ProjectCreate>({ name: '', description: '', status: 'active', due_date: null });
  const [toast, setToast] = useState<string | null>(null);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [detailProject, setDetailProject] = useState<ProjectResponse | null>(null);
  const [detailTasks, setDetailTasks] = useState<TaskResponse[]>([]);
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskResponse | null>(null);
  const [taskForm, setTaskForm] = useState<TaskCreate>({ title: '', description: '', project_id: '', status: 'todo', priority: 'medium', due_date: null });
  const loadProjects = useCallback(async (params: ProjectListParams) => {
    setLoading(true);
    try {
      const data = await list_projects(params);
      setProjects(data.items);
      setTotalPages(data.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);
  const loadDetail = useCallback(async (projectId: string) => {
    setLoading(true);
    try {
      const [proj, tasks] = await Promise.all([
        get_project(projectId),
        list_tasks({ project_id: projectId, page_size: 100 })
      ]);
      setDetailProject(proj);
      setDetailTasks(tasks.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    if (id) {
      loadDetail(id);
    } else {
      loadProjects(filters);
    }
  }, [id, filters, loadProjects, loadDetail]);
  const handleSearch = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    const timeout = setTimeout(() => {
      setFilters((f) => ({ ...f, search: value || undefined, page: 1 }));
    }, 300);
    setSearchDebounce(timeout);
  };
  const handleStatusFilter = (status: string) => {
    setFilters((f) => ({ ...f, status: status as ProjectListParams['status'], page: 1 }));
  };
  const openCreateModal = () => {
    setEditingProject(null);
    setForm({ name: '', description: '', status: 'active', due_date: null });
    setShowModal(true);
  };
  const openEditModal = (project: ProjectResponse) => {
    setEditingProject(project);
    setForm({ name: project.name, description: project.description || '', status: project.status, due_date: project.due_date });
    setShowModal(true);
  };
  const closeModal = () => {
    setShowModal(false);
    setEditingProject(null);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingProject) {
        const updated = await update_project(editingProject.id, form as ProjectUpdate);
        if (id) {
          setDetailProject(updated);
        } else {
          setProjects((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
        }
        setToast('Project updated successfully');
      } else {
        const created = await create_project(form);
        setProjects((prev) => [created, ...prev]);
        setToast('Project created successfully');
      }
      closeModal();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async (project: ProjectResponse) => {
    if (!window.confirm('Delete this project and all its tasks?')) return;
    try {
      await delete_project(project.id);
      setProjects((prev) => prev.filter((p) => p.id !== project.id));
      setToast('Project deleted successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openTaskCreateModal = () => {
    setEditingTask(null);
    setTaskForm({ title: '', description: '', project_id: id || '', status: 'todo', priority: 'medium', due_date: null });
    setShowTaskModal(true);
  };
  const openTaskEditModal = (task: TaskResponse) => {
    setEditingTask(task);
    setTaskForm({ title: task.title, description: task.description || '', project_id: task.project_id, status: task.status, priority: task.priority, due_date: task.due_date });
    setShowTaskModal(true);
  };
  const closeTaskModal = () => {
    setShowTaskModal(false);
    setEditingTask(null);
  };
  const handleTaskSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingTask) {
        const updated = await update_task(editingTask.id, taskForm as TaskUpdate);
        setDetailTasks((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
        setToast('Task updated successfully');
      } else {
        const created = await create_task(taskForm);
        setDetailTasks((prev) => [created, ...prev]);
        setToast('Task created successfully');
      }
      closeTaskModal();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleTaskDelete = async (task: TaskResponse) => {
    if (!window.confirm('Delete this task?')) return;
    try {
      await delete_task(task.id);
      setDetailTasks((prev) => prev.filter((t) => t.id !== task.id));
      setToast('Task deleted successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  if (id && detailProject) {
    return (
      <div>
        <div className="detail-header">
          <div>
            <button className="btn btn-secondary" onClick={() => navigate('/projects')} style={{ marginBottom: '12px' }}>← Back</button>
            <h1 className="detail-title">{detailProject.name}</h1>
          </div>
          <button className="btn btn-primary" onClick={() => openEditModal(detailProject)}>Edit Project</button>
        </div>
        <div className="card" style={{ marginBottom: '24px' }}>
          <div className="detail-meta">
            <div className="meta-item"><label>Status</label><span className={`pill pill-${detailProject.status}`}>{detailProject.status.replace('_', ' ')}</span></div>
            <div className="meta-item"><label>Tasks</label><span>{detailProject.task_count}</span></div>
            <div className="meta-item"><label>Due Date</label><span>{detailProject.due_date || 'Not set'}</span></div>
            <div className="meta-item"><label>Created</label><span>{new Date(detailProject.created_at).toLocaleDateString()}</span></div>
          </div>
          {detailProject.description && <p style={{ color: 'var(--text-muted)' }}>{detailProject.description}</p>}
        </div>
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h3 className="section-title" style={{ margin: 0 }}>Tasks</h3>
            <button className="btn btn-primary" onClick={openTaskCreateModal}>+ Add Task</button>
          </div>
          {detailTasks.length === 0 ? (
            <div className="empty-state"><h3>No tasks yet</h3><p>Add your first task to this project</p></div>
          ) : (
            <div className="table-container">
              <table>
                <thead><tr><th>Title</th><th>Status</th><th>Priority</th><th>Due Date</th><th>Actions</th></tr></thead>
                <tbody>
                  {detailTasks.map((task) => (
                    <tr key={task.id}>
                      <td>{task.title} {task.is_overdue && <span className="badge-overdue">Overdue</span>}</td>
                      <td><span className={`pill pill-${task.status}`}>{task.status.replace('_', ' ')}</span></td>
                      <td><span className={`pill pill-${task.priority}`}>{task.priority}</span></td>
                      <td>{task.due_date || '-'}</td>
                      <td className="actions">
                        <button className="btn-icon" onClick={() => openTaskEditModal(task)} title="Edit"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg></button>
                        <button className="btn-icon" onClick={() => handleTaskDelete(task)} title="Delete"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg></button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
        {showTaskModal && (
          <div className="modal-overlay" onClick={closeTaskModal}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header"><h2 className="modal-title">{editingTask ? 'Edit Task' : 'New Task'}</h2><button className="btn-icon" onClick={closeTaskModal}>×</button></div>
              <form onSubmit={handleTaskSubmit}>
                <div className="form-group"><label className="form-label">Title *</label><input className="form-input" value={taskForm.title} onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })} required /></div>
                <div className="form-group"><label className="form-label">Description</label><textarea className="form-input" value={taskForm.description || ''} onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Status</label><select className="form-input" value={taskForm.status} onChange={(e) => setTaskForm({ ...taskForm, status: e.target.value as TaskCreate['status'] })}>{TASK_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select></div>
                <div className="form-group"><label className="form-label">Priority</label><select className="form-input" value={taskForm.priority} onChange={(e) => setTaskForm({ ...taskForm, priority: e.target.value as TaskCreate['priority'] })}>{TASK_PRIORITY_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}</select></div>
                <div className="form-group"><label className="form-label">Due Date</label><input type="date" className="form-input" value={taskForm.due_date || ''} onChange={(e) => setTaskForm({ ...taskForm, due_date: e.target.value || null })} /></div>
                <div className="form-actions"><button type="button" className="btn btn-secondary" onClick={closeTaskModal}>Cancel</button><button type="submit" className="btn btn-primary">{editingTask ? 'Update' : 'Create'}</button></div>
              </form>
            </div>
          </div>
        )}
        {showModal && (
          <div className="modal-overlay" onClick={closeModal}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header"><h2 className="modal-title">Edit Project</h2><button className="btn-icon" onClick={closeModal}>×</button></div>
              <form onSubmit={handleSubmit}>
                <div className="form-group"><label className="form-label">Name *</label><input className="form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></div>
                <div className="form-group"><label className="form-label">Description</label><textarea className="form-input" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Status</label><select className="form-input" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as ProjectCreate['status'] })}>{PROJECT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select></div>
                <div className="form-group"><label className="form-label">Due Date</label><input type="date" className="form-input" value={form.due_date || ''} onChange={(e) => setForm({ ...form, due_date: e.target.value || null })} /></div>
                <div className="form-actions"><button type="button" className="btn btn-secondary" onClick={closeModal}>Cancel</button><button type="submit" className="btn btn-primary">Update</button></div>
              </form>
            </div>
          </div>
        )}
        {toast && <div className="toast">{toast}</div>}
      </div>
    );
  }
  const columns: Column<ProjectResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill pill-${v}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'task_count', header: 'Tasks', render: (v) => String(v) },
    { key: 'due_date', header: 'Due Date', render: (v) => v ? String(v) : '-' },
    { key: 'created_at', header: 'Created', render: (v) => new Date(String(v)).toLocaleDateString() },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="btn-icon" onClick={() => navigate(`/projects/${row.id}`)} title="View"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg></button>
        <button className="btn-icon" onClick={() => openEditModal(row)} title="Edit"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg></button>
        <button className="btn-icon" onClick={() => handleDelete(row)} title="Delete"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg></button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Projects</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ New Project</button>
      </div>
      <div className="filters">
        <input type="text" className="filter-input" placeholder="Search projects..." onChange={(e) => handleSearch(e.target.value)} />
        <select className="filter-input" onChange={(e) => handleStatusFilter(e.target.value)} defaultValue="">
          <option value="">All Statuses</option>
          {PROJECT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading">Loading projects...</div>
        ) : error ? (
          <div className="error">{error}</div>
        ) : projects.length === 0 ? (
          <div className="empty-state">
            <h3>No projects found</h3>
            <p>Create your first project to get started</p>
            <button className="btn btn-primary" onClick={openCreateModal}>+ New Project</button>
          </div>
        ) : (
          <>
            <DataTable data={projects} columns={columns} keyField="id" />
            {totalPages > 1 && (
              <div className="pagination">
                <button disabled={filters.page === 1} onClick={() => setFilters((f) => ({ ...f, page: (f.page || 1) - 1 }))}>Prev</button>
                <span style={{ padding: '8px 12px' }}>Page {filters.page} of {totalPages}</span>
                <button disabled={filters.page === totalPages} onClick={() => setFilters((f) => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
              </div>
            )}
          </>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">{editingProject ? 'Edit Project' : 'New Project'}</h2><button className="btn-icon" onClick={closeModal}>×</button></div>
            <form onSubmit={handleSubmit}>
              <div className="form-group"><label className="form-label">Name *</label><input className="form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-input" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Status</label><select className="form-input" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as ProjectCreate['status'] })}>{PROJECT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Due Date</label><input type="date" className="form-input" value={form.due_date || ''} onChange={(e) => setForm({ ...form, due_date: e.target.value || null })} /></div>
              <div className="form-actions"><button type="button" className="btn btn-secondary" onClick={closeModal}>Cancel</button><button type="submit" className="btn btn-primary">{editingProject ? 'Update' : 'Create'}</button></div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}