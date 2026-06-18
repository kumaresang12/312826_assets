import { useState, useEffect } from 'react';
import { get_tasks, get_projects, get_users, create_task, update_task, delete_task } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import { TASK_STATUS_OPTIONS, TASK_PRIORITY_OPTIONS } from '../types';
import type { TaskResponse, TaskCreate, TaskUpdate, TaskListParams, ProjectResponse, UserResponse } from '../types';
export default function TasksPage() {
  const [tasks, setTasks] = useState<TaskResponse[]>([]);
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<TaskListParams>({ page: 1, page_size: 20 });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskResponse | null>(null);
  const [form, setForm] = useState<TaskCreate>({ title: '', project_id: '', status: 'todo', priority: 'medium' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadTasks = async (params: TaskListParams) => {
    setLoading(true);
    try {
      const res = await get_tasks(params);
      setTasks(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const loadDropdownData = async () => {
    try {
      const [projRes, userRes] = await Promise.all([get_projects({ page_size: 100 }), get_users({ page_size: 100 })]);
      setProjects(projRes.items);
      setUsers(userRes.items);
    } catch (e) {
      console.error(e);
    }
  };
  useEffect(() => {
    loadDropdownData();
  }, []);
  useEffect(() => {
    loadTasks(filters);
  }, [filters]);
  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };
  const handleSearchChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => setFilters(f => ({ ...f, search: value || undefined, page: 1 })), 300));
  };
  const openCreateModal = () => {
    setEditingTask(null);
    setForm({ title: '', project_id: projects[0]?.id || '', status: 'todo', priority: 'medium' });
    setModalOpen(true);
  };
  const openEditModal = (task: TaskResponse) => {
    setEditingTask(task);
    setForm({ title: task.title, description: task.description, project_id: task.project_id, assignee_id: task.assignee_id, status: task.status, priority: task.priority, due_date: task.due_date });
    setModalOpen(true);
  };
  const closeModal = () => {
    setModalOpen(false);
    setEditingTask(null);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingTask) {
        const updated = await update_task(editingTask.id, form as TaskUpdate);
        setTasks(tasks.map(t => t.id === updated.id ? updated : t));
        showToast('Task updated successfully');
      } else {
        const created = await create_task(form);
        setTasks([created, ...tasks]);
        showToast('Task created successfully');
      }
      closeModal();
    } catch (e) {
      showToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (task: TaskResponse) => {
    if (!window.confirm(`Delete task "${task.title}"?`)) return;
    try {
      await delete_task(task.id);
      setTasks(tasks.filter(t => t.id !== task.id));
      showToast('Task deleted successfully');
    } catch (e) {
      showToast((e as Error).message);
    }
  };
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'todo': return 'gray';
      case 'in_progress': return 'blue';
      case 'review': return 'yellow';
      case 'done': return 'green';
      default: return 'gray';
    }
  };
  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'low': return 'gray';
      case 'medium': return 'blue';
      case 'high': return 'orange';
      case 'urgent': return 'red';
      default: return 'gray';
    }
  };
  const columns: Column<TaskResponse>[] = [
    { key: 'title', header: 'Title' },
    { key: 'project_name', header: 'Project' },
    { key: 'assignee_name', header: 'Assignee', render: (v) => String(v ?? 'Unassigned') },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill pill-${getStatusColor(String(v))}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'priority', header: 'Priority', render: (v) => <span className={`pill pill-${getPriorityColor(String(v))}`}>{String(v)}</span> },
    { key: 'due_date', header: 'Due Date', render: (v) => v ? new Date(String(v)).toLocaleDateString() : '-' },
    { key: 'is_overdue', header: 'Status', render: (v, row) => row.is_overdue ? <span className="overdue-badge">Overdue</span> : null },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Tasks</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ New Task</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input type="text" className="filter-input" placeholder="Search tasks..." onChange={e => handleSearchChange(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Project</label>
          <select className="filter-select" onChange={e => setFilters(f => ({ ...f, project_id: e.target.value || undefined, page: 1 }))}>
            <option value="">All Projects</option>
            {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Assignee</label>
          <select className="filter-select" onChange={e => setFilters(f => ({ ...f, assignee_id: e.target.value || undefined, page: 1 }))}>
            <option value="">All Assignees</option>
            {users.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" onChange={e => setFilters(f => ({ ...f, status: e.target.value as TaskListParams['status'] || undefined, page: 1 }))}>
            <option value="">All Statuses</option>
            {TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Priority</label>
          <select className="filter-select" onChange={e => setFilters(f => ({ ...f, priority: e.target.value as TaskListParams['priority'] || undefined, page: 1 }))}>
            <option value="">All Priorities</option>
            {TASK_PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>
      </div>
      <div className="table-container">
        {loading ? <div className="loading">Loading tasks...</div> : error ? <div className="empty-state"><p>{error}</p></div> : (
          <>
            <DataTable data={tasks} columns={columns} keyField="id" actions={(task) => (
              <>
                <button className="icon-btn edit" onClick={() => openEditModal(task)} title="Edit">✏️</button>
                <button className="icon-btn delete" onClick={() => handleDelete(task)} title="Delete">🗑️</button>
              </>
            )} />
            <div className="pagination">
              <div className="pagination-info">Showing {tasks.length} of {total} tasks</div>
              <div className="pagination-btns">
                <button className="btn btn-secondary" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Previous</button>
                <button className="btn btn-secondary" disabled={filters.page === totalPages} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingTask ? 'Edit Task' : 'New Task'}</h2>
              <button className="icon-btn" onClick={closeModal}>✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Title</label>
                  <input type="text" className="form-input" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value || null })} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Project</label>
                  <select className="form-select" value={form.project_id} onChange={e => setForm({ ...form, project_id: e.target.value })} required>
                    <option value="">Select project</option>
                    {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Assignee</label>
                  <select className="form-select" value={form.assignee_id || ''} onChange={e => setForm({ ...form, assignee_id: e.target.value || null })}>
                    <option value="">Unassigned</option>
                    {users.filter(u => u.status === 'active').map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={form.status || 'todo'} onChange={e => setForm({ ...form, status: e.target.value as TaskCreate['status'] })}>
                    {TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Priority</label>
                  <select className="form-select" value={form.priority || 'medium'} onChange={e => setForm({ ...form, priority: e.target.value as TaskCreate['priority'] })}>
                    {TASK_PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Due Date</label>
                  <input type="date" className="form-input" value={form.due_date || ''} onChange={e => setForm({ ...form, due_date: e.target.value || null })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={closeModal}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving || !form.title || !form.project_id}>{saving ? 'Saving...' : editingTask ? 'Update' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}