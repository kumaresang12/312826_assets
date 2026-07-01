import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { get_tasks, get_projects, create_task, update_task, delete_task } from '../api-client';
import type { Task, TaskCreate, TaskUpdate, TaskListParams, TaskStatus, TaskPriority, Project } from '../types';
import { TASK_STATUS_OPTIONS, TASK_PRIORITY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function TasksPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [projectFilter, setProjectFilter] = useState(searchParams.get('project_id') || '');
  const [statusFilter, setStatusFilter] = useState<TaskStatus | ''>(searchParams.get('status') as TaskStatus || '');
  const [priorityFilter, setPriorityFilter] = useState<TaskPriority | ''>(searchParams.get('priority') as TaskPriority || '');
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [form, setForm] = useState<TaskCreate>({ title: '', description: '', project_id: '', status: 'todo', priority: 'medium', due_date: '' });
  const [saving, setSaving] = useState(false);
  const [statusDropdown, setStatusDropdown] = useState<string | null>(null);
  const [priorityDropdown, setPriorityDropdown] = useState<string | null>(null);
  const loadTasks = useCallback(async (params: TaskListParams) => {
    try {
      setLoading(true);
      const data = await get_tasks(params);
      setTasks(data.items);
      setTotal(data.total);
      setPage(data.page);
      setTotalPages(data.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    const loadProjects = async () => {
      try {
        const data = await get_projects({ page_size: 100 });
        setProjects(data.items);
      } catch (e) {
        console.error(e);
      }
    };
    loadProjects();
  }, []);
  useEffect(() => {
    const params: TaskListParams = { page };
    if (search) params.search = search;
    if (projectFilter) params.project_id = projectFilter;
    if (statusFilter) params.status = statusFilter;
    if (priorityFilter) params.priority = priorityFilter;
    loadTasks(params);
  }, [page, search, projectFilter, statusFilter, priorityFilter, loadTasks]);
  const updateSearchParams = (updates: Record<string, string>) => {
    const params = new URLSearchParams();
    const all = { search, project_id: projectFilter, status: statusFilter, priority: priorityFilter, ...updates };
    Object.entries(all).forEach(([k, v]) => { if (v) params.set(k, v); });
    setSearchParams(params);
  };
  const handleSearchChange = (value: string) => {
    setSearch(value);
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => { setPage(1); updateSearchParams({ search: value }); }, 300));
  };
  const handleProjectFilterChange = (value: string) => { setProjectFilter(value); setPage(1); updateSearchParams({ project_id: value }); };
  const handleStatusFilterChange = (value: string) => { setStatusFilter(value as TaskStatus | ''); setPage(1); updateSearchParams({ status: value }); };
  const handlePriorityFilterChange = (value: string) => { setPriorityFilter(value as TaskPriority | ''); setPage(1); updateSearchParams({ priority: value }); };
  const openCreateModal = () => {
    setEditingTask(null);
    setForm({ title: '', description: '', project_id: projects[0]?.id || '', status: 'todo', priority: 'medium', due_date: '' });
    setModalOpen(true);
  };
  const openEditModal = (task: Task) => {
    setEditingTask(task);
    setForm({
      title: task.title,
      description: task.description || '',
      project_id: task.project_id,
      status: task.status,
      priority: task.priority,
      due_date: task.due_date || '',
    });
    setModalOpen(true);
  };
  const closeModal = () => { setModalOpen(false); setEditingTask(null); };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload: TaskCreate | TaskUpdate = {
        title: form.title,
        description: form.description || null,
        project_id: form.project_id,
        status: form.status,
        priority: form.priority,
        due_date: form.due_date || null,
      };
      if (editingTask) {
        const updated = await update_task(editingTask.id, payload);
        setTasks(prev => prev.map(t => t.id === updated.id ? updated : t));
        setToast('Task updated successfully');
      } else {
        const created = await create_task(payload as TaskCreate);
        setTasks(prev => [created, ...prev]);
        setTotal(prev => prev + 1);
        setToast('Task created successfully');
      }
      closeModal();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (task: Task) => {
    if (!window.confirm('Delete this task?')) return;
    try {
      await delete_task(task.id);
      setTasks(prev => prev.filter(t => t.id !== task.id));
      setTotal(prev => prev - 1);
      setToast('Task deleted successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleStatusChange = async (task: Task, newStatus: TaskStatus) => {
    try {
      const updated = await update_task(task.id, { status: newStatus });
      setTasks(prev => prev.map(t => t.id === updated.id ? updated : t));
      setStatusDropdown(null);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handlePriorityChange = async (task: Task, newPriority: TaskPriority) => {
    try {
      const updated = await update_task(task.id, { priority: newPriority });
      setTasks(prev => prev.map(t => t.id === updated.id ? updated : t));
      setPriorityDropdown(null);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const columns: Column<Task>[] = [
    {
      key: 'title',
      header: 'Title',
      render: (_, row) => (
        <div>
          <div style={{ fontWeight: 500 }}>{row.title}</div>
          {row.is_overdue && row.due_date && <span className="overdue"><span className="overdue-icon">⚠️</span>Overdue</span>}
        </div>
      ),
    },
    { key: 'project_name', header: 'Project' },
    {
      key: 'status',
      header: 'Status',
      render: (_, row) => (
        <div style={{ position: 'relative' }}>
          <span className={`pill pill-${row.status}`} onClick={(e) => { e.stopPropagation(); setStatusDropdown(statusDropdown === row.id ? null : row.id); setPriorityDropdown(null); }}>
            {row.status.replace('_', ' ')}
          </span>
          {statusDropdown === row.id && (
            <div className="dropdown" onClick={e => e.stopPropagation()}>
              {TASK_STATUS_OPTIONS.map(s => (
                <div key={s} className="dropdown-item" onClick={() => handleStatusChange(row, s)}>{s.replace('_', ' ')}</div>
              ))}
            </div>
          )}
        </div>
      ),
    },
    {
      key: 'priority',
      header: 'Priority',
      render: (_, row) => (
        <div style={{ position: 'relative' }}>
          <span className={`pill pill-${row.priority}`} onClick={(e) => { e.stopPropagation(); setPriorityDropdown(priorityDropdown === row.id ? null : row.id); setStatusDropdown(null); }}>
            {row.priority}
          </span>
          {priorityDropdown === row.id && (
            <div className="dropdown" onClick={e => e.stopPropagation()}>
              {TASK_PRIORITY_OPTIONS.map(p => (
                <div key={p} className="dropdown-item" onClick={() => handlePriorityChange(row, p)}>{p}</div>
              ))}
            </div>
          )}
        </div>
      ),
    },
    {
      key: 'due_date',
      header: 'Due Date',
      render: (v, row) => v ? <span className={row.is_overdue ? 'overdue' : ''}>{String(v)}</span> : '—',
    },
    { key: 'created_at', header: 'Created', render: (v) => new Date(String(v)).toLocaleDateString() },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions" onClick={e => e.stopPropagation()}>
          <button className="icon-btn" onClick={() => openEditModal(row)} title="Edit">✏️</button>
          <button className="icon-btn danger" onClick={() => handleDelete(row)} title="Delete">🗑️</button>
        </div>
      ),
    },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Tasks</h1>
        <button className="btn btn-primary" onClick={openCreateModal} disabled={projects.length === 0}>+ New Task</button>
      </div>
      <div className="filters-bar">
        <input type="text" className="filter-input" placeholder="Search tasks..." value={search} onChange={e => handleSearchChange(e.target.value)} />
        <select className="filter-input" value={projectFilter} onChange={e => handleProjectFilterChange(e.target.value)}>
          <option value="">All Projects</option>
          {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <select className="filter-input" value={statusFilter} onChange={e => handleStatusFilterChange(e.target.value)}>
          <option value="">All Status</option>
          {TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-input" value={priorityFilter} onChange={e => handlePriorityFilterChange(e.target.value)}>
          <option value="">All Priority</option>
          {TASK_PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
        </select>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading">Loading tasks...</div>
        ) : error ? (
          <div className="empty-state"><div className="empty-state-text">Error: {error}</div></div>
        ) : tasks.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">✅</div>
            <div className="empty-state-text">No tasks found</div>
            {projects.length > 0 && <button className="btn btn-primary" onClick={openCreateModal}>Create Task</button>}
          </div>
        ) : (
          <>
            <DataTable data={tasks} columns={columns} />
            <div className="pagination">
              <button className="btn btn-secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
              <span className="pagination-info">Page {page} of {totalPages} ({total} total)</span>
              <button className="btn btn-secondary" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>Next</button>
            </div>
          </>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingTask ? 'Edit Task' : 'New Task'}</h2>
              <button className="modal-close" onClick={closeModal}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Title</label>
                  <input type="text" className="form-control" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-control" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Project</label>
                  <select className="form-control" value={form.project_id} onChange={e => setForm({ ...form, project_id: e.target.value })} required>
                    <option value="">Select project</option>
                    {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-control" value={form.status} onChange={e => setForm({ ...form, status: e.target.value as TaskStatus })}>
                    {TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Priority</label>
                  <select className="form-control" value={form.priority} onChange={e => setForm({ ...form, priority: e.target.value as TaskPriority })}>
                    {TASK_PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Due Date</label>
                  <input type="date" className="form-control" value={form.due_date || ''} onChange={e => setForm({ ...form, due_date: e.target.value })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={closeModal}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}