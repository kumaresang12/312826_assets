import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { list_tasks, create_task, update_task, delete_task, get_task, list_projects } from '../api-client';
import type { Task, TaskCreate, TaskUpdate, TaskListParams, Project, TaskStatus, TaskPriority } from '../types';
import { TASK_STATUS_OPTIONS, TASK_PRIORITY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
function formatDate(dateStr: string | null): string {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}
function getStatusPillClass(status: string): string {
  switch (status) {
    case 'todo': return 'pill pill-gray';
    case 'in_progress': return 'pill pill-blue';
    case 'review': return 'pill pill-yellow';
    case 'done': return 'pill pill-green';
    default: return 'pill pill-gray';
  }
}
function getPriorityPillClass(priority: string): string {
  switch (priority) {
    case 'low': return 'pill pill-gray';
    case 'medium': return 'pill pill-blue';
    case 'high': return 'pill pill-orange';
    case 'urgent': return 'pill pill-red';
    default: return 'pill pill-gray';
  }
}
export default function TasksPage() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [filters, setFilters] = useState<TaskListParams>({ page: 1, page_size: 20 });
  const [searchInput, setSearchInput] = useState('');
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [form, setForm] = useState<TaskCreate>({ title: '', status: 'todo', priority: 'medium', description: null, due_date: null, project_id: null });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [detailTask, setDetailTask] = useState<Task | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [statusDropdownId, setStatusDropdownId] = useState<string | null>(null);
  const loadTasks = async (params: TaskListParams) => {
    setLoading(true);
    try {
      const res = await list_tasks(params);
      setTasks(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  const loadProjects = async () => {
    try {
      const res = await list_projects({ page_size: 100 });
      setProjects(res.items);
    } catch (e) {
      console.error('Failed to load projects', e);
    }
  };
  const loadDetail = async (taskId: string) => {
    setDetailLoading(true);
    try {
      const task = await get_task(taskId);
      setDetailTask(task);
    } catch (e) {
      showToast((e as Error).message, 'error');
      navigate('/tasks');
    } finally {
      setDetailLoading(false);
    }
  };
  useEffect(() => {
    loadProjects();
  }, []);
  useEffect(() => {
    if (id) {
      loadDetail(id);
    } else {
      setDetailTask(null);
      loadTasks(filters);
    }
  }, [id, filters]);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const handleSearchChange = (value: string) => {
    setSearchInput(value);
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setFilters((prev) => ({ ...prev, search: value || undefined, page: 1 }));
    }, 300);
    setDebounceTimer(timer);
  };
  const handleFilterChange = (key: keyof TaskListParams, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value || undefined, page: 1 }));
  };
  const handlePageChange = (newPage: number) => {
    setFilters((prev) => ({ ...prev, page: newPage }));
  };
  const openCreateModal = () => {
    setEditingTask(null);
    setForm({ title: '', status: 'todo', priority: 'medium', description: null, due_date: null, project_id: null });
    setModalOpen(true);
  };
  const openEditModal = (task: Task, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setEditingTask(task);
    setForm({
      title: task.title,
      status: task.status,
      priority: task.priority,
      description: task.description,
      due_date: task.due_date,
      project_id: task.project_id,
    });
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
        const updateData: TaskUpdate = { ...form };
        await update_task(editingTask.id, updateData);
        showToast('Task updated successfully', 'success');
        if (id) loadDetail(id);
      } else {
        await create_task(form);
        showToast('Task created successfully', 'success');
      }
      closeModal();
      if (!id) loadTasks(filters);
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (task: Task, e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (!window.confirm(`Are you sure you want to delete "${task.title}"?`)) return;
    try {
      await delete_task(task.id);
      showToast('Task deleted successfully', 'success');
      if (id) navigate('/tasks');
      else loadTasks(filters);
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };
  const handleStatusChange = async (task: Task, newStatus: TaskStatus) => {
    setStatusDropdownId(null);
    try {
      await update_task(task.id, { status: newStatus });
      showToast('Status updated', 'success');
      loadTasks(filters);
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };
  const columns: Column<Task>[] = [
    { key: 'title', header: 'Title' },
    {
      key: 'status',
      header: 'Status',
      render: (val, row) => (
        <div className="status-dropdown" onClick={(e) => e.stopPropagation()}>
          <span className={getStatusPillClass(val as string)} onClick={() => setStatusDropdownId(statusDropdownId === row.id ? null : row.id)} style={{ cursor: 'pointer' }}>
            {(val as string).replace('_', ' ')}
          </span>
          {statusDropdownId === row.id && (
            <div className="status-dropdown-menu">
              {TASK_STATUS_OPTIONS.map((s) => (
                <div key={s} className="status-option" onClick={() => handleStatusChange(row, s)}>
                  {s.replace('_', ' ')}
                </div>
              ))}
            </div>
          )}
        </div>
      ),
    },
    {
      key: 'priority',
      header: 'Priority',
      render: (val) => <span className={getPriorityPillClass(val as string)}>{val as string}</span>,
    },
    { key: 'project_name', header: 'Project', render: (val) => (val as string) || '—' },
    {
      key: 'due_date',
      header: 'Due Date',
      render: (val, row) => (
        <span className={row.is_overdue ? 'overdue-badge' : ''}>
          {formatDate(val as string | null)}
        </span>
      ),
    },
    { key: 'created_at', header: 'Created', render: (val) => formatDate(val as string) },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions-cell" onClick={(e) => e.stopPropagation()}>
          <button className="action-btn" onClick={(e) => openEditModal(row, e)} title="Edit">✏️</button>
          <button className="action-btn danger" onClick={(e) => handleDelete(row, e)} title="Delete">🗑️</button>
        </div>
      ),
    },
  ];
  if (id && detailTask) {
    return (
      <div className="detail-page">
        {detailLoading ? (
          <div className="loading-skeleton" style={{ height: 200 }} />
        ) : (
          <>
            <div className="detail-header">
              <div>
                <h1 className="detail-title">{detailTask.title}</h1>
                <div className="detail-meta">
                  Created {formatDate(detailTask.created_at)}
                  {detailTask.is_overdue && <span className="overdue-badge" style={{ marginLeft: '1rem' }}>Overdue</span>}
                </div>
              </div>
              <div className="detail-actions">
                <button className="btn btn-secondary" onClick={() => navigate('/tasks')}>← Back</button>
                <button className="btn btn-primary" onClick={() => openEditModal(detailTask)}>Edit</button>
                <button className="btn btn-danger" onClick={() => handleDelete(detailTask)}>Delete</button>
              </div>
            </div>
            <div className="card">
              <div className="card-body">
                <div className="detail-grid">
                  <div className="detail-field">
                    <div className="detail-label">Status</div>
                    <div className="detail-value">
                      <span className={getStatusPillClass(detailTask.status)}>{detailTask.status.replace('_', ' ')}</span>
                    </div>
                  </div>
                  <div className="detail-field">
                    <div className="detail-label">Priority</div>
                    <div className="detail-value">
                      <span className={getPriorityPillClass(detailTask.priority)}>{detailTask.priority}</span>
                    </div>
                  </div>
                  <div className="detail-field">
                    <div className="detail-label">Project</div>
                    <div className="detail-value">{detailTask.project_name || '—'}</div>
                  </div>
                  <div className="detail-field">
                    <div className="detail-label">Due Date</div>
                    <div className="detail-value">{formatDate(detailTask.due_date)}</div>
                  </div>
                  <div className="detail-field">
                    <div className="detail-label">Last Updated</div>
                    <div className="detail-value">{formatDate(detailTask.updated_at)}</div>
                  </div>
                </div>
                {detailTask.description && (
                  <div className="detail-field" style={{ marginTop: '1.5rem' }}>
                    <div className="detail-label">Description</div>
                    <div className="detail-value">{detailTask.description}</div>
                  </div>
                )}
              </div>
            </div>
          </>
        )}
        {modalOpen && (
          <div className="modal-overlay" onClick={closeModal}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h2 className="modal-title">Edit Task</h2>
                <button className="modal-close" onClick={closeModal}>×</button>
              </div>
              <form onSubmit={handleSubmit}>
                <div className="modal-body">
                  <div className="form-group">
                    <label className="form-label required">Title</label>
                    <input className="form-input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Description</label>
                    <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value || null })} />
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                    <div className="form-group">
                      <label className="form-label required">Status</label>
                      <select className="form-select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as TaskStatus })}>
                        {TASK_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label required">Priority</label>
                      <select className="form-select" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as TaskPriority })}>
                        {TASK_PRIORITY_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}
                      </select>
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Project</label>
                    <select className="form-select" value={form.project_id || ''} onChange={(e) => setForm({ ...form, project_id: e.target.value || null })}>
                      <option value="">No Project</option>
                      {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Due Date</label>
                    <input type="date" className="form-input" value={form.due_date || ''} onChange={(e) => setForm({ ...form, due_date: e.target.value || null })} />
                  </div>
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn btn-secondary" onClick={closeModal}>Cancel</button>
                  <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving…' : 'Save'}</button>
                </div>
              </form>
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
        <h1 className="page-title">Tasks</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ New Task</button>
      </div>
      <div className="filters-bar">
        <input
          type="text"
          className="filter-input"
          placeholder="Search tasks..."
          value={searchInput}
          onChange={(e) => handleSearchChange(e.target.value)}
        />
        <select
          className="filter-select"
          value={filters.status || ''}
          onChange={(e) => handleFilterChange('status', e.target.value)}
        >
          <option value="">All Statuses</option>
          {TASK_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select
          className="filter-select"
          value={filters.priority || ''}
          onChange={(e) => handleFilterChange('priority', e.target.value)}
        >
          <option value="">All Priorities</option>
          {TASK_PRIORITY_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}
        </select>
        <select
          className="filter-select"
          value={filters.project_id || ''}
          onChange={(e) => handleFilterChange('project_id', e.target.value)}
        >
          <option value="">All Projects</option>
          {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
      </div>
      <div className="card">
        <DataTable
          data={tasks}
          columns={columns}
          loading={loading}
          onRowClick={(row) => navigate(`/tasks/${row.id}`)}
          emptyMessage="No tasks found"
        />
        {totalPages > 1 && (
          <div className="pagination">
            <div className="pagination-info">
              Showing {tasks.length} of {total} tasks
            </div>
            <div className="pagination-buttons">
              <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => handlePageChange(page - 1)}>Previous</button>
              <span style={{ padding: '0 1rem', alignSelf: 'center' }}>Page {page} of {totalPages}</span>
              <button className="btn btn-secondary btn-sm" disabled={page === totalPages} onClick={() => handlePageChange(page + 1)}>Next</button>
            </div>
          </div>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingTask ? 'Edit Task' : 'Create Task'}</h2>
              <button className="modal-close" onClick={closeModal}>×</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Title</label>
                  <input className="form-input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value || null })} />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label required">Status</label>
                    <select className="form-select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as TaskStatus })}>
                      {TASK_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Priority</label>
                    <select className="form-select" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as TaskPriority })}>
                      {TASK_PRIORITY_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}
                    </select>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Project</label>
                  <select className="form-select" value={form.project_id || ''} onChange={(e) => setForm({ ...form, project_id: e.target.value || null })}>
                    <option value="">No Project</option>
                    {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Due Date</label>
                  <input type="date" className="form-input" value={form.due_date || ''} onChange={(e) => setForm({ ...form, due_date: e.target.value || null })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={closeModal}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving…' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}