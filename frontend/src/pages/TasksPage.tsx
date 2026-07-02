import { useState, useEffect } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { list_tasks, create_task, update_task, delete_task, get_task, list_projects } from '../api-client';
import type { Task, TaskCreate, TaskUpdate, Project, TaskStatus, TaskPriority, TaskListParams } from '../types';
import { TASK_STATUS_OPTIONS, TASK_PRIORITY_OPTIONS } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
export default function TasksPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  if (id) {
    return <TaskDetailView id={id} />;
  }
  return <TaskListView initialStatus={searchParams.get('status') as TaskStatus | null} initialPriority={searchParams.get('priority') as TaskPriority | null} />;
}
function TaskListView({ initialStatus, initialPriority }: { initialStatus: TaskStatus | null; initialPriority: TaskPriority | null }) {
  const navigate = useNavigate();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<TaskListParams>({ status: initialStatus || undefined, priority: initialPriority || undefined, page: 1, page_size: 20 });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [showModal, setShowModal] = useState(false);
  const [editTask, setEditTask] = useState<Task | null>(null);
  const [form, setForm] = useState<TaskCreate>({ title: '', status: 'todo', priority: 'medium' });
  const [saving, setSaving] = useState(false);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [statusDropdown, setStatusDropdown] = useState<string | null>(null);
  useEffect(() => {
    loadProjects();
  }, []);
  useEffect(() => {
    loadTasks();
  }, [filters]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const loadProjects = async () => {
    try {
      const res = await list_projects({ page_size: 100 });
      setProjects(res.items);
    } catch (e) {
      console.error(e);
    }
  };
  const loadTasks = async () => {
    setLoading(true);
    try {
      const res = await list_tasks(filters);
      setTasks(res.items);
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
      await create_task(form);
      setShowModal(false);
      setForm({ title: '', status: 'todo', priority: 'medium' });
      setToast('Task created');
      loadTasks();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleUpdate = async () => {
    if (!editTask) return;
    setSaving(true);
    try {
      const updateData: TaskUpdate = { title: form.title, description: form.description, status: form.status, priority: form.priority, project_id: form.project_id, due_date: form.due_date };
      await update_task(editTask.id, updateData);
      setEditTask(null);
      setForm({ title: '', status: 'todo', priority: 'medium' });
      setToast('Task updated');
      loadTasks();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleStatusChange = async (task: Task, newStatus: TaskStatus) => {
    try {
      await update_task(task.id, { status: newStatus });
      setStatusDropdown(null);
      setToast('Status updated');
      loadTasks();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async (task: Task) => {
    if (!window.confirm(`Delete task "${task.title}"?`)) return;
    try {
      await delete_task(task.id);
      setToast('Task deleted');
      loadTasks();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openEdit = (task: Task) => {
    setEditTask(task);
    setForm({ title: task.title, description: task.description || '', status: task.status, priority: task.priority, project_id: task.project_id || undefined, due_date: task.due_date || '' });
  };
  const getStatusPill = (task: Task) => {
    const classes: Record<TaskStatus, string> = { todo: 'pill-gray', in_progress: 'pill-blue', completed: 'pill-green', cancelled: 'pill-red' };
    return (
      <div className="status-dropdown" onClick={(e) => e.stopPropagation()}>
        <span className={`pill ${classes[task.status]}`} style={{ cursor: 'pointer' }} onClick={() => setStatusDropdown(statusDropdown === task.id ? null : task.id)}>
          {task.status.replace('_', ' ')}
        </span>
        {statusDropdown === task.id && (
          <div className="status-dropdown-menu">
            {TASK_STATUS_OPTIONS.map((s) => (
              <div key={s} className="status-dropdown-item" onClick={() => handleStatusChange(task, s)}>{s.replace('_', ' ')}</div>
            ))}
          </div>
        )}
      </div>
    );
  };
  const getPriorityPill = (priority: TaskPriority) => {
    const classes: Record<TaskPriority, string> = { low: 'pill-gray', medium: 'pill-yellow', high: 'pill-orange', urgent: 'pill-red' };
    return <span className={`pill ${classes[priority]}`}>{priority}</span>;
  };
  const columns: Column<Task>[] = [
    { key: 'title', header: 'Title', render: (_, row) => (
      <span className={row.is_overdue ? 'overdue' : ''}>{row.title}</span>
    )},
    { key: 'status', header: 'Status', render: (_, row) => getStatusPill(row) },
    { key: 'priority', header: 'Priority', render: (v) => getPriorityPill(v as TaskPriority) },
    { key: 'project_name', header: 'Project', render: (v) => v || '-' },
    { key: 'due_date', header: 'Due Date', render: (v, row) => v ? <span className={row.is_overdue ? 'overdue' : ''}>{new Date(v as string).toLocaleDateString()}</span> : '-' },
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
        <h1 className="page-title">Tasks</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ New Task</button>
      </div>
      {error && <div className="error">{error}</div>}
      <div className="filters">
        <input type="text" className="input input-search" placeholder="Search tasks..." onChange={(e) => handleSearch(e.target.value)} />
        <select className="select" value={filters.status || ''} onChange={(e) => setFilters((f) => ({ ...f, status: (e.target.value || undefined) as TaskStatus | undefined, page: 1 }))}>
          <option value="">All Statuses</option>
          {TASK_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select className="select" value={filters.priority || ''} onChange={(e) => setFilters((f) => ({ ...f, priority: (e.target.value || undefined) as TaskPriority | undefined, page: 1 }))}>
          <option value="">All Priorities</option>
          {TASK_PRIORITY_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}
        </select>
        <select className="select" value={filters.project_id || ''} onChange={(e) => setFilters((f) => ({ ...f, project_id: e.target.value || undefined, page: 1 }))}>
          <option value="">All Projects</option>
          {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
      </div>
      <DataTable data={tasks} columns={columns} onRowClick={(row) => navigate(`/tasks/${row.id}`)} loading={loading} />
      {!loading && tasks.length > 0 && (
        <div className="pagination">
          <span className="pagination-info">Showing {tasks.length} of {total} tasks</span>
          <div className="pagination-buttons">
            <button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => setFilters((f) => ({ ...f, page: (f.page || 1) - 1 }))}>Previous</button>
            <button className="btn btn-secondary btn-sm" disabled={filters.page === totalPages} onClick={() => setFilters((f) => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
          </div>
        </div>
      )}
      {(showModal || editTask) && (
        <div className="modal-overlay" onClick={() => { setShowModal(false); setEditTask(null); }}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editTask ? 'Edit Task' : 'New Task'}</h2>
              <button className="modal-close" onClick={() => { setShowModal(false); setEditTask(null); }}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Title <span className="form-required">*</span></label>
                <input type="text" className="input form-input" value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="input form-input form-textarea" value={form.description || ''} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="select form-input" value={form.status} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as TaskStatus }))}>
                  {TASK_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Priority</label>
                <select className="select form-input" value={form.priority} onChange={(e) => setForm((f) => ({ ...f, priority: e.target.value as TaskPriority }))}>
                  {TASK_PRIORITY_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Project</label>
                <select className="select form-input" value={form.project_id || ''} onChange={(e) => setForm((f) => ({ ...f, project_id: e.target.value || undefined }))}>
                  <option value="">No Project</option>
                  {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Due Date</label>
                <input type="date" className="input form-input" value={form.due_date || ''} onChange={(e) => setForm((f) => ({ ...f, due_date: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => { setShowModal(false); setEditTask(null); }}>Cancel</button>
              <button className="btn btn-primary" disabled={saving || !form.title} onClick={editTask ? handleUpdate : handleCreate}>
                {saving ? 'Saving...' : (editTask ? 'Update' : 'Create')}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
function TaskDetailView({ id }: { id: string }) {
  const navigate = useNavigate();
  const [task, setTask] = useState<Task | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [form, setForm] = useState<TaskCreate>({ title: '', status: 'todo', priority: 'medium' });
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
      const [taskData, projectsData] = await Promise.all([get_task(id), list_projects({ page_size: 100 })]);
      setTask(taskData);
      setProjects(projectsData.items);
      setForm({ title: taskData.title, description: taskData.description || '', status: taskData.status, priority: taskData.priority, project_id: taskData.project_id || undefined, due_date: taskData.due_date || '' });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const handleUpdate = async () => {
    setSaving(true);
    try {
      const updateData: TaskUpdate = { title: form.title, description: form.description, status: form.status, priority: form.priority, project_id: form.project_id, due_date: form.due_date };
      await update_task(id, updateData);
      setShowEditModal(false);
      setToast('Task updated');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async () => {
    if (!window.confirm('Delete this task?')) return;
    try {
      await delete_task(id);
      navigate('/tasks');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const getStatusPill = (status: TaskStatus) => {
    const classes: Record<TaskStatus, string> = { todo: 'pill-gray', in_progress: 'pill-blue', completed: 'pill-green', cancelled: 'pill-red' };
    return <span className={`pill ${classes[status]}`}>{status.replace('_', ' ')}</span>;
  };
  const getPriorityPill = (priority: TaskPriority) => {
    const classes: Record<TaskPriority, string> = { low: 'pill-gray', medium: 'pill-yellow', high: 'pill-orange', urgent: 'pill-red' };
    return <span className={`pill ${classes[priority]}`}>{priority}</span>;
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
  if (error || !task) {
    return (
      <div>
        <button className="btn btn-secondary" onClick={() => navigate('/tasks')}>← Back</button>
        <div className="error" style={{ marginTop: '1rem' }}>{error || 'Task not found'}</div>
      </div>
    );
  }
  return (
    <div>
      <button className="btn btn-secondary" onClick={() => navigate('/tasks')} style={{ marginBottom: '1rem' }}>← Back to Tasks</button>
      <div className="card" style={{ padding: '1.5rem' }}>
        <div className="detail-header">
          <div>
            <h1 className={`detail-title ${task.is_overdue ? 'overdue' : ''}`}>{task.title}</h1>
            <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
              {getStatusPill(task.status)}
              {getPriorityPill(task.priority)}
              {task.is_overdue && <span className="pill pill-red">Overdue</span>}
            </div>
          </div>
          <div className="detail-actions">
            <button className="btn btn-secondary" onClick={() => setShowEditModal(true)}>Edit</button>
            <button className="btn btn-danger" onClick={handleDelete}>Delete</button>
          </div>
        </div>
        <div className="detail-grid" style={{ marginTop: '1.5rem' }}>
          <div className="detail-field">
            <div className="detail-label">Description</div>
            <div className="detail-value">{task.description || '-'}</div>
          </div>
          <div className="detail-field">
            <div className="detail-label">Project</div>
            <div className="detail-value">
              {task.project_id ? (
                <span style={{ color: 'var(--color-primary)', cursor: 'pointer' }} onClick={() => navigate(`/projects/${task.project_id}`)}>
                  {task.project_name}
                </span>
              ) : '-'}
            </div>
          </div>
          <div className="detail-field">
            <div className="detail-label">Due Date</div>
            <div className={`detail-value ${task.is_overdue ? 'overdue' : ''}`}>
              {task.due_date ? new Date(task.due_date).toLocaleDateString() : '-'}
            </div>
          </div>
          <div className="detail-field">
            <div className="detail-label">Created</div>
            <div className="detail-value">{new Date(task.created_at).toLocaleString()}</div>
          </div>
          <div className="detail-field">
            <div className="detail-label">Last Updated</div>
            <div className="detail-value">{new Date(task.updated_at).toLocaleString()}</div>
          </div>
        </div>
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Task</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Title <span className="form-required">*</span></label>
                <input type="text" className="input form-input" value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="input form-input form-textarea" value={form.description || ''} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="select form-input" value={form.status} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as TaskStatus }))}>
                  {TASK_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Priority</label>
                <select className="select form-input" value={form.priority} onChange={(e) => setForm((f) => ({ ...f, priority: e.target.value as TaskPriority }))}>
                  {TASK_PRIORITY_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Project</label>
                <select className="select form-input" value={form.project_id || ''} onChange={(e) => setForm((f) => ({ ...f, project_id: e.target.value || undefined }))}>
                  <option value="">No Project</option>
                  {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Due Date</label>
                <input type="date" className="input form-input" value={form.due_date || ''} onChange={(e) => setForm((f) => ({ ...f, due_date: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" disabled={saving || !form.title} onClick={handleUpdate}>{saving ? 'Saving...' : 'Update'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}