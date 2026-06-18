import { useState, useEffect, useCallback } from 'react';
import { list_tasks, list_projects, create_task, update_task, delete_task } from '../api-client';
import type { TaskResponse, TaskCreate, TaskUpdate, TaskListParams, ProjectResponse } from '../types';
import { TASK_STATUS_OPTIONS, TASK_PRIORITY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function TasksPage() {
  const [tasks, setTasks] = useState<TaskResponse[]>([]);
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<TaskListParams>({ page: 1, page_size: 20 });
  const [totalPages, setTotalPages] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskResponse | null>(null);
  const [form, setForm] = useState<TaskCreate>({ title: '', description: '', project_id: '', status: 'todo', priority: 'medium', due_date: null });
  const [toast, setToast] = useState<string | null>(null);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadTasks = useCallback(async (params: TaskListParams) => {
    setLoading(true);
    try {
      const data = await list_tasks(params);
      setTasks(data.items);
      setTotalPages(data.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);
  const loadProjects = useCallback(async () => {
    try {
      const data = await list_projects({ page_size: 100 });
      setProjects(data.items);
    } catch (e) {
      console.error('Failed to load projects', e);
    }
  }, []);
  useEffect(() => {
    loadProjects();
  }, [loadProjects]);
  useEffect(() => {
    loadTasks(filters);
  }, [filters, loadTasks]);
  const handleSearch = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    const timeout = setTimeout(() => {
      setFilters((f) => ({ ...f, search: value || undefined, page: 1 }));
    }, 300);
    setSearchDebounce(timeout);
  };
  const handleProjectFilter = (projectId: string) => {
    setFilters((f) => ({ ...f, project_id: projectId || undefined, page: 1 }));
  };
  const handleStatusFilter = (status: string) => {
    setFilters((f) => ({ ...f, status: status as TaskListParams['status'], page: 1 }));
  };
  const handlePriorityFilter = (priority: string) => {
    setFilters((f) => ({ ...f, priority: priority as TaskListParams['priority'], page: 1 }));
  };
  const openCreateModal = () => {
    setEditingTask(null);
    setForm({ title: '', description: '', project_id: projects[0]?.id || '', status: 'todo', priority: 'medium', due_date: null });
    setShowModal(true);
  };
  const openEditModal = (task: TaskResponse) => {
    setEditingTask(task);
    setForm({ title: task.title, description: task.description || '', project_id: task.project_id, status: task.status, priority: task.priority, due_date: task.due_date });
    setShowModal(true);
  };
  const closeModal = () => {
    setShowModal(false);
    setEditingTask(null);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingTask) {
        const updated = await update_task(editingTask.id, form as TaskUpdate);
        setTasks((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
        setToast('Task updated successfully');
      } else {
        const created = await create_task(form);
        setTasks((prev) => [created, ...prev]);
        setToast('Task created successfully');
      }
      closeModal();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async (task: TaskResponse) => {
    if (!window.confirm('Delete this task?')) return;
    try {
      await delete_task(task.id);
      setTasks((prev) => prev.filter((t) => t.id !== task.id));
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
  const columns: Column<TaskResponse>[] = [
    { key: 'title', header: 'Title', render: (v, row) => (<span>{String(v)} {row.is_overdue && <span className="badge-overdue">Overdue</span>}</span>) },
    { key: 'project_name', header: 'Project' },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill pill-${v}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'priority', header: 'Priority', render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'due_date', header: 'Due Date', render: (v) => v ? String(v) : '-' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="btn-icon" onClick={() => openEditModal(row)} title="Edit"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg></button>
        <button className="btn-icon" onClick={() => handleDelete(row)} title="Delete"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg></button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Tasks</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ New Task</button>
      </div>
      <div className="filters">
        <input type="text" className="filter-input" placeholder="Search tasks..." onChange={(e) => handleSearch(e.target.value)} />
        <select className="filter-input" onChange={(e) => handleProjectFilter(e.target.value)} defaultValue="">
          <option value="">All Projects</option>
          {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <select className="filter-input" onChange={(e) => handleStatusFilter(e.target.value)} defaultValue="">
          <option value="">All Statuses</option>
          {TASK_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-input" onChange={(e) => handlePriorityFilter(e.target.value)} defaultValue="">
          <option value="">All Priorities</option>
          {TASK_PRIORITY_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}
        </select>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading">Loading tasks...</div>
        ) : error ? (
          <div className="error">{error}</div>
        ) : tasks.length === 0 ? (
          <div className="empty-state">
            <h3>No tasks found</h3>
            <p>Create your first task to get started</p>
            <button className="btn btn-primary" onClick={openCreateModal}>+ New Task</button>
          </div>
        ) : (
          <>
            <DataTable data={tasks} columns={columns} keyField="id" />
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
            <div className="modal-header"><h2 className="modal-title">{editingTask ? 'Edit Task' : 'New Task'}</h2><button className="btn-icon" onClick={closeModal}>×</button></div>
            <form onSubmit={handleSubmit}>
              <div className="form-group"><label className="form-label">Title *</label><input className="form-input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-input" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Project *</label><select className="form-input" value={form.project_id} onChange={(e) => setForm({ ...form, project_id: e.target.value })} required>{projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Status</label><select className="form-input" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as TaskCreate['status'] })}>{TASK_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Priority</label><select className="form-input" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as TaskCreate['priority'] })}>{TASK_PRIORITY_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Due Date</label><input type="date" className="form-input" value={form.due_date || ''} onChange={(e) => setForm({ ...form, due_date: e.target.value || null })} /></div>
              <div className="form-actions"><button type="button" className="btn btn-secondary" onClick={closeModal}>Cancel</button><button type="submit" className="btn btn-primary">{editingTask ? 'Update' : 'Create'}</button></div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}