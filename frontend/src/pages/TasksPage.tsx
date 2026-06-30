import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_tasks, list_projects, create_task, update_task, delete_task } from '../api-client';
import { TASK_STATUS_OPTIONS, TASK_PRIORITY_OPTIONS } from '../types';
import type { Task, TaskCreate, TaskUpdate, TaskListParams, TaskStatus, TaskPriority, Project } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function TasksPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [totalPages, setTotalPages] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [filters, setFilters] = useState<TaskListParams>({
    search: searchParams.get('search') || '',
    status: (searchParams.get('status') as TaskStatus) || undefined,
    priority: (searchParams.get('priority') as TaskPriority) || undefined,
    project_id: searchParams.get('project_id') || undefined,
    page: 1,
    page_size: 20,
  });
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [form, setForm] = useState<TaskCreate>({
    title: '',
    description: '',
    status: 'todo',
    priority: 'medium',
    project_id: '',
    due_date: '',
  });
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (params: TaskListParams) => {
    try {
      setLoading(true);
      const [tasksRes, projectsRes] = await Promise.all([
        list_tasks(params),
        list_projects({ page_size: 100 }),
      ]);
      setTasks(tasksRes.items);
      setTotalPages(tasksRes.total_pages);
      setCurrentPage(tasksRes.page);
      setProjects(projectsRes.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData(filters);
  }, [filters]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleSearchChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => {
      setFilters((prev) => ({ ...prev, search: value, page: 1 }));
    }, 300);
    setDebounce(t);
  };
  const updateUrlParams = (key: string, value: string) => {
    const params = new URLSearchParams(searchParams);
    if (value) {
      params.set(key, value);
    } else {
      params.delete(key);
    }
    setSearchParams(params);
  };
  const openCreateModal = () => {
    setEditingTask(null);
    setForm({ title: '', description: '', status: 'todo', priority: 'medium', project_id: '', due_date: '' });
    setModalOpen(true);
  };
  const openEditModal = (task: Task) => {
    setEditingTask(task);
    setForm({
      title: task.title,
      description: task.description || '',
      status: task.status,
      priority: task.priority,
      project_id: task.project_id || '',
      due_date: task.due_date || '',
    });
    setModalOpen(true);
  };
  const handleSubmit = async () => {
    try {
      const payload: TaskCreate | TaskUpdate = {
        title: form.title,
        description: form.description || null,
        status: form.status,
        priority: form.priority,
        project_id: form.project_id || null,
        due_date: form.due_date || null,
      };
      if (editingTask) {
        const updated = await update_task(editingTask.id, payload);
        setTasks((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
        setToast('Task updated successfully');
      } else {
        const created = await create_task(payload as TaskCreate);
        setTasks((prev) => [created, ...prev]);
        setToast('Task created successfully');
      }
      setModalOpen(false);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this task?')) return;
    try {
      await delete_task(id);
      setTasks((prev) => prev.filter((t) => t.id !== id));
      setToast('Task deleted successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const columns: Column<Task>[] = [
    { key: 'title', header: 'Title' },
    { key: 'project_name', header: 'Project', render: (value) => String(value || '-') },
    {
      key: 'status',
      header: 'Status',
      render: (value) => <span className={`pill pill-${value}`}>{String(value).replace('_', ' ')}</span>,
    },
    {
      key: 'priority',
      header: 'Priority',
      render: (value) => <span className={`pill pill-${value}`}>{String(value)}</span>,
    },
    {
      key: 'due_date',
      header: 'Due Date',
      render: (value, row) => {
        if (!value) return '-';
        const dateStr = new Date(String(value)).toLocaleDateString();
        return <span className={row.is_overdue ? 'text-danger' : ''}>{dateStr}</span>;
      },
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => new Date(String(value)).toLocaleDateString(),
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="icon-btn" onClick={() => openEditModal(row)} title="Edit">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
          </button>
          <button className="icon-btn danger" onClick={() => handleDelete(row.id)} title="Delete">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
          </button>
        </div>
      ),
    },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Tasks</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ New Task</button>
      </div>
      <div className="filters-bar">
        <input
          type="text"
          className="filter-input"
          placeholder="Search tasks..."
          defaultValue={filters.search}
          onChange={(e) => handleSearchChange(e.target.value)}
        />
        <select
          className="filter-select"
          value={filters.project_id || ''}
          onChange={(e) => {
            setFilters((prev) => ({ ...prev, project_id: e.target.value || undefined, page: 1 }));
            updateUrlParams('project_id', e.target.value);
          }}
        >
          <option value="">All Projects</option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>{p.name}</option>
          ))}
        </select>
        <select
          className="filter-select"
          value={filters.status || ''}
          onChange={(e) => {
            setFilters((prev) => ({ ...prev, status: e.target.value ? (e.target.value as TaskStatus) : undefined, page: 1 }));
            updateUrlParams('status', e.target.value);
          }}
        >
          <option value="">All Statuses</option>
          {TASK_STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>{s.replace('_', ' ')}</option>
          ))}
        </select>
        <select
          className="filter-select"
          value={filters.priority || ''}
          onChange={(e) => {
            setFilters((prev) => ({ ...prev, priority: e.target.value ? (e.target.value as TaskPriority) : undefined, page: 1 }));
            updateUrlParams('priority', e.target.value);
          }}
        >
          <option value="">All Priorities</option>
          {TASK_PRIORITY_OPTIONS.map((p) => (
            <option key={p} value={p}>{p}</option>
          ))}
        </select>
      </div>
      {loading ? (
        <div className="loading">Loading...</div>
      ) : error ? (
        <div className="empty-state text-danger">{error}</div>
      ) : (
        <>
          <DataTable data={tasks} columns={columns} keyField="id" />
          {totalPages > 1 && (
            <div className="pagination">
              <button
                className="pagination-btn"
                disabled={currentPage === 1}
                onClick={() => setFilters((prev) => ({ ...prev, page: currentPage - 1 }))}
              >
                Previous
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                <button
                  key={p}
                  className={`pagination-btn ${p === currentPage ? 'active' : ''}`}
                  onClick={() => setFilters((prev) => ({ ...prev, page: p }))}
                >
                  {p}
                </button>
              ))}
              <button
                className="pagination-btn"
                disabled={currentPage === totalPages}
                onClick={() => setFilters((prev) => ({ ...prev, page: currentPage + 1 }))}
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editingTask ? 'Edit Task' : 'New Task'}</h3>
              <button className="icon-btn" onClick={() => setModalOpen(false)}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Title</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.title}
                  onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-textarea"
                  value={form.description || ''}
                  onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Project</label>
                <select
                  className="form-select"
                  value={form.project_id || ''}
                  onChange={(e) => setForm((prev) => ({ ...prev, project_id: e.target.value }))}
                >
                  <option value="">No Project</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select
                  className="form-select"
                  value={form.status}
                  onChange={(e) => setForm((prev) => ({ ...prev, status: e.target.value as TaskStatus }))}
                >
                  {TASK_STATUS_OPTIONS.map((s) => (
                    <option key={s} value={s}>{s.replace('_', ' ')}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Priority</label>
                <select
                  className="form-select"
                  value={form.priority}
                  onChange={(e) => setForm((prev) => ({ ...prev, priority: e.target.value as TaskPriority }))}
                >
                  {TASK_PRIORITY_OPTIONS.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Due Date</label>
                <input
                  type="date"
                  className="form-input"
                  value={form.due_date || ''}
                  onChange={(e) => setForm((prev) => ({ ...prev, due_date: e.target.value }))}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={!form.title.trim()}>
                {editingTask ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}