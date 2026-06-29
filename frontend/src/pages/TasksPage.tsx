import { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { get_tasks, get_projects, create_task, update_task, delete_task } from '../api-client';
import type { TaskResponse, TaskListParams, TaskCreateRequest, TaskUpdateRequest, TaskStatus, TaskPriority, ProjectResponse } from '../types';
import { TASK_STATUS_OPTIONS, TASK_PRIORITY_OPTIONS } from '../types';

export default function TasksPage() {
  const [searchParams] = useSearchParams();
  const [tasks, setTasks] = useState<TaskResponse[]>([]);
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [projectFilter, setProjectFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState<TaskStatus | ''>((searchParams.get('status') as TaskStatus) || '');
  const [priorityFilter, setPriorityFilter] = useState<TaskPriority | ''>('');
  const [showModal, setShowModal] = useState(false);
  const [editTask, setEditTask] = useState<TaskResponse | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [formData, setFormData] = useState<TaskCreateRequest>({ title: '', description: '', project_id: '', status: 'todo', priority: 'medium', due_date: null });
  const [saving, setSaving] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState<string | null>(null);

  const loadTasks = useCallback(async (params: TaskListParams) => {
    setLoading(true);
    try {
      const data = await get_tasks(params);
      setTasks(data.items);
      setTotal(data.total);
      setPage(data.page);
      setTotalPages(data.total_pages);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  }, []);

  const loadProjects = useCallback(async () => {
    try {
      const data = await get_projects({ page_size: 100 });
      setProjects(data.items);
    } catch (e) {
      console.error(e);
    }
  }, []);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  useEffect(() => {
    loadTasks({
      search: search || undefined,
      project_id: projectFilter || undefined,
      status: statusFilter || undefined,
      priority: priorityFilter || undefined,
      page
    });
  }, [search, projectFilter, statusFilter, priorityFilter, page, loadTasks]);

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

  const openCreateModal = () => {
    setEditTask(null);
    setFormData({ title: '', description: '', project_id: projects[0]?.id || '', status: 'todo', priority: 'medium', due_date: null });
    setShowModal(true);
  };

  const openEditModal = (task: TaskResponse) => {
    setEditTask(task);
    setFormData({
      title: task.title,
      description: task.description || '',
      project_id: task.project_id,
      status: task.status,
      priority: task.priority,
      due_date: task.due_date
    });
    setShowModal(true);
  };

  const handleSaveTask = async () => {
    if (!formData.title.trim()) {
      showToast('Title is required', 'error');
      return;
    }
    if (!formData.project_id) {
      showToast('Project is required', 'error');
      return;
    }
    setSaving(true);
    try {
      if (editTask) {
        const updated = await update_task(editTask.id, formData as TaskUpdateRequest);
        setTasks(prev => prev.map(t => t.id === updated.id ? updated : t));
        showToast('Task updated', 'success');
      } else {
        await create_task(formData);
        loadTasks({ search, project_id: projectFilter || undefined, status: statusFilter || undefined, priority: priorityFilter || undefined, page: 1 });
        showToast('Task created', 'success');
      }
      setShowModal(false);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (task: TaskResponse) => {
    if (!window.confirm('Delete this task?')) return;
    try {
      await delete_task(task.id);
      setTasks(prev => prev.filter(t => t.id !== task.id));
      showToast('Task deleted', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };

  const handleStatusChange = async (task: TaskResponse, newStatus: TaskStatus) => {
    setUpdatingStatus(task.id);
    try {
      const updated = await update_task(task.id, { status: newStatus });
      setTasks(prev => prev.map(t => t.id === updated.id ? updated : t));
      showToast('Status updated', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setUpdatingStatus(null);
    }
  };

  const formatDate = (date: string | null) => date ? new Date(date).toLocaleDateString() : '-';

  const columns: Column<TaskResponse>[] = [
    {
      key: 'title', header: 'Title', render: (v, row) => (
        <div>
          {String(v)}
          {row.is_overdue && <span className="pill pill-overdue" style={{ marginLeft: '0.5rem' }}>Overdue</span>}
        </div>
      )
    },
    { key: 'project_name', header: 'Project' },
    {
      key: 'status', header: 'Status', render: (v, row) => (
        <select
          className={`inline-status-select pill-${v}`}
          value={String(v)}
          onChange={e => handleStatusChange(row, e.target.value as TaskStatus)}
          onClick={e => e.stopPropagation()}
          disabled={updatingStatus === row.id}
        >
          {TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
      )
    },
    { key: 'priority', header: 'Priority', render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span> },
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

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Tasks</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ New Task</button>
      </div>
      <div className="filters-bar">
        <input className="filter-input" placeholder="Search tasks..." defaultValue={search} onChange={e => handleSearchChange(e.target.value)} />
        <select className="filter-select" value={projectFilter} onChange={e => { setProjectFilter(e.target.value); setPage(1); }}>
          <option value="">All Projects</option>
          {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <select className="filter-select" value={statusFilter} onChange={e => { setStatusFilter(e.target.value as TaskStatus | ''); setPage(1); }}>
          <option value="">All Statuses</option>
          {TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-select" value={priorityFilter} onChange={e => { setPriorityFilter(e.target.value as TaskPriority | ''); setPage(1); }}>
          <option value="">All Priorities</option>
          {TASK_PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
        </select>
      </div>
      <DataTable
        data={tasks}
        columns={columns}
        loading={loading}
        emptyMessage="No tasks found"
      />
      {totalPages > 1 && (
        <div className="pagination">
          <span className="pagination-info">Showing {tasks.length} of {total} tasks</span>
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
              <h2 className="modal-title">{editTask ? 'Edit Task' : 'New Task'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Title</label>
                <input className="form-input" value={formData.title} onChange={e => setFormData({ ...formData, title: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={formData.description || ''} onChange={e => setFormData({ ...formData, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Project</label>
                <select className="form-select" value={formData.project_id} onChange={e => setFormData({ ...formData, project_id: e.target.value })}>
                  <option value="">Select a project</option>
                  {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={formData.status} onChange={e => setFormData({ ...formData, status: e.target.value as TaskStatus })}>
                  {TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Priority</label>
                <select className="form-select" value={formData.priority} onChange={e => setFormData({ ...formData, priority: e.target.value as TaskPriority })}>
                  {TASK_PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Due Date</label>
                <input type="date" className="form-input" value={formData.due_date || ''} onChange={e => setFormData({ ...formData, due_date: e.target.value || null })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSaveTask} disabled={saving}>{saving ? 'Saving...' : editTask ? 'Save' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}