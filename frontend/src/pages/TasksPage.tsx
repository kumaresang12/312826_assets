import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_tasks, create_task, update_task, delete_task, update_task_status, list_users, list_projects } from '../api-client';
import type { Task, TaskCreate, TaskUpdate, TaskListParams, User, Project, TaskStatus, TaskPriority } from '../types';
import { TASK_STATUS_OPTIONS, TASK_PRIORITY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
const MOCK_USER_ID = '00000000-0000-0000-0000-000000000001';
export default function TasksPage() {
  const navigate = useNavigate();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [filters, setFilters] = useState<TaskListParams>({});
  const [form, setForm] = useState<TaskCreate>({ title: '', created_by_id: MOCK_USER_ID, priority: 'medium', status: 'todo' });
  const loadTasks = async () => {
    setLoading(true);
    try {
      const [tasksRes, usersRes, projectsRes] = await Promise.all([
        list_tasks(filters),
        list_users({ page_size: 100 }),
        list_projects({ page_size: 100 })
      ]);
      setTasks(tasksRes.items);
      setUsers(usersRes.items);
      setProjects(projectsRes.items);
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadTasks(); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleCreate = async () => {
    try {
      await create_task(form);
      setShowModal(false);
      setForm({ title: '', created_by_id: MOCK_USER_ID, priority: 'medium', status: 'todo' });
      setToast({ message: 'Task created', type: 'success' });
      loadTasks();
    } catch (e) { setToast({ message: (e as Error).message, type: 'error' }); }
  };
  const handleUpdate = async () => {
    if (!editingTask) return;
    try {
      const data: TaskUpdate = { title: form.title, description: form.description, status: form.status, priority: form.priority, project_id: form.project_id, due_date: form.due_date, estimated_hours: form.estimated_hours, tags: form.tags };
      await update_task(editingTask.id, data);
      setShowModal(false);
      setEditingTask(null);
      setToast({ message: 'Task updated', type: 'success' });
      loadTasks();
    } catch (e) { setToast({ message: (e as Error).message, type: 'error' }); }
  };
  const handleDelete = async (task: Task) => {
    if (!window.confirm(`Delete task ${task.task_number}?`)) return;
    try {
      await delete_task(task.id);
      setToast({ message: 'Task deleted', type: 'success' });
      loadTasks();
    } catch (e) { setToast({ message: (e as Error).message, type: 'error' }); }
  };
  const handleStatusChange = async (task: Task, newStatus: TaskStatus) => {
    try {
      await update_task_status(task.id, { status: newStatus });
      setToast({ message: 'Status updated', type: 'success' });
      loadTasks();
    } catch (e) { setToast({ message: (e as Error).message, type: 'error' }); }
  };
  const openEdit = (task: Task) => {
    setEditingTask(task);
    setForm({ title: task.title, description: task.description, status: task.status, priority: task.priority, project_id: task.project_id, due_date: task.due_date, estimated_hours: task.estimated_hours, created_by_id: task.created_by_id, tags: task.tags });
    setShowModal(true);
  };
  const clearFilters = () => setFilters({});
  const columns: Column<Task>[] = [
    { key: 'task_number', header: 'ID' },
    { key: 'title', header: 'Title', render: (val) => <span style={{ fontWeight: 500 }}>{String(val)}</span> },
    { key: 'status', header: 'Status', render: (val, row) => (
      <div className="inline-select" onClick={e => e.stopPropagation()}>
        <select className="input" style={{ padding: '4px 24px 4px 8px', fontSize: 12 }} value={val as string} onChange={e => handleStatusChange(row, e.target.value as TaskStatus)}>
          {TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
      </div>
    )},
    { key: 'priority', header: 'Priority', render: (val) => <span className={`pill pill-${val}`}>{String(val)}</span> },
    { key: 'assignees', header: 'Assignees', render: (val) => {
      const assignees = val as User[];
      if (!assignees?.length) return <span style={{ color: 'var(--text-muted)' }}>Unassigned</span>;
      return <div className="avatar-group">{assignees.slice(0, 3).map(a => <div key={a.id} className="avatar" title={a.full_name}>{a.full_name.charAt(0)}</div>)}{assignees.length > 3 && <div className="avatar">+{assignees.length - 3}</div>}</div>;
    }},
    { key: 'project', header: 'Project', render: (val) => val ? <span onClick={e => { e.stopPropagation(); navigate(`/projects/${(val as Project).id}`); }} style={{ cursor: 'pointer', color: 'var(--accent-primary)' }}>{(val as Project).name}</span> : '-' },
    { key: 'due_date', header: 'Due Date', render: (val, row) => (
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        {val ? new Date(val as string).toLocaleDateString() : '-'}
        {row.is_overdue && <span className="overdue-badge"><span className="overdue-dot" /></span>}
      </div>
    )},
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell" onClick={e => e.stopPropagation()}>
        <button className="action-btn" onClick={() => openEdit(row)}>✏️</button>
        <button className="action-btn danger" onClick={() => handleDelete(row)}>🗑️</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Tasks</h1>
          <p className="page-subtitle">All tasks across projects</p>
        </div>
        <button className="btn btn-primary" onClick={() => { setEditingTask(null); setForm({ title: '', created_by_id: MOCK_USER_ID, priority: 'medium', status: 'todo' }); setShowModal(true); }}>+ New Task</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input className="input" placeholder="Search tasks..." value={filters.search || ''} onChange={e => setFilters({ ...filters, search: e.target.value })} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="input" value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value as TaskStatus || undefined })}>
            <option value="">All</option>
            {TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Priority</label>
          <select className="input" value={filters.priority || ''} onChange={e => setFilters({ ...filters, priority: e.target.value as TaskPriority || undefined })}>
            <option value="">All</option>
            {TASK_PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Project</label>
          <select className="input" value={filters.project_id || ''} onChange={e => setFilters({ ...filters, project_id: e.target.value || undefined })}>
            <option value="">All</option>
            {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Assignee</label>
          <select className="input" value={filters.assignee_id || ''} onChange={e => setFilters({ ...filters, assignee_id: e.target.value || undefined })}>
            <option value="">All</option>
            {users.map(u => <option key={u.id} value={u.id}>{u.full_name}</option>)}
          </select>
        </div>
        <div className="checkbox-group">
          <input type="checkbox" className="checkbox" id="overdue" checked={filters.is_overdue || false} onChange={e => setFilters({ ...filters, is_overdue: e.target.checked || undefined })} />
          <label className="checkbox-label" htmlFor="overdue">Overdue only</label>
        </div>
        <button className="btn btn-sm btn-secondary" onClick={clearFilters}>Clear</button>
      </div>
      <DataTable data={tasks} columns={columns} loading={loading} keyField="id" onRowClick={(t) => navigate(`/tasks/${t.id}`)} />
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editingTask ? 'Edit Task' : 'Create Task'}</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Title</label>
                <input className="form-input" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-input" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value || null })} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-input" value={form.status || 'todo'} onChange={e => setForm({ ...form, status: e.target.value as TaskStatus })}>
                    {TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">Priority</label>
                  <select className="form-input" value={form.priority || 'medium'} onChange={e => setForm({ ...form, priority: e.target.value as TaskPriority })}>
                    {TASK_PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Project</label>
                <select className="form-input" value={form.project_id || ''} onChange={e => setForm({ ...form, project_id: e.target.value || null })}>
                  <option value="">No project</option>
                  {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                <div className="form-group">
                  <label className="form-label">Due Date</label>
                  <input type="date" className="form-input" value={form.due_date || ''} onChange={e => setForm({ ...form, due_date: e.target.value || null })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Estimated Hours</label>
                  <input type="number" className="form-input" value={form.estimated_hours || ''} onChange={e => setForm({ ...form, estimated_hours: e.target.value ? Number(e.target.value) : null })} />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={editingTask ? handleUpdate : handleCreate}>{editingTask ? 'Save' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast toast-${toast.type}`}>{toast.message}</div>}
    </div>
  );
}