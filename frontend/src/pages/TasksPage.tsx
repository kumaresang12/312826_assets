import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_tasks, create_task, update_task, delete_task, list_modules } from '../api-client';
import type { TaskResponse, TaskCreate, TaskUpdate, TaskListParams, ModuleResponse } from '../types';
import { TASK_STATUS_OPTIONS, PRIORITY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
const statusPillClass = (s: string) => {
  const map: Record<string, string> = { todo: 'pill-gray', in_progress: 'pill-blue', review: 'pill-purple', done: 'pill-green', blocked: 'pill-red' };
  return map[s] || 'pill-gray';
};
const priorityPillClass = (p: string) => {
  const map: Record<string, string> = { low: 'pill-gray', medium: 'pill-blue', high: 'pill-orange', critical: 'pill-red' };
  return map[p] || 'pill-gray';
};
export default function TasksPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [tasks, setTasks] = useState<TaskResponse[]>([]);
  const [modules, setModules] = useState<ModuleResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<TaskListParams>({
    search: searchParams.get('search') || '',
    module_id: searchParams.get('module_id') || undefined,
    status: (searchParams.get('status') as TaskListParams['status']) || undefined,
    priority: (searchParams.get('priority') as TaskListParams['priority']) || undefined,
    assignee: searchParams.get('assignee') || '',
    page: 1,
    page_size: 20,
  });
  const [showModal, setShowModal] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskResponse | null>(null);
  const [form, setForm] = useState<TaskCreate>({ title: '', module_id: '' });
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [inlineEdit, setInlineEdit] = useState<string | null>(null);
  const loadTasks = async (params: TaskListParams) => {
    setLoading(true);
    setError(null);
    try {
      const data = await list_tasks(params);
      setTasks(data.items);
      setTotal(data.total);
      setPage(data.page);
      setTotalPages(data.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const loadModules = async () => {
    try {
      const data = await list_modules({ page_size: 100 });
      setModules(data.items);
    } catch (e) {
      console.error(e);
    }
  };
  useEffect(() => {
    loadModules();
  }, []);
  useEffect(() => {
    loadTasks(filters);
  }, [filters]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleSearchChange = (value: string, field: 'search' | 'assignee') => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => {
      setFilters((f) => ({ ...f, [field]: value, page: 1 }));
    }, 300);
    setDebounce(t);
  };
  const handleFilterChange = (key: keyof TaskListParams, value: string) => {
    setFilters((f) => ({ ...f, [key]: value || undefined, page: 1 }));
    if (value) {
      searchParams.set(key, value);
    } else {
      searchParams.delete(key);
    }
    setSearchParams(searchParams);
  };
  const openCreateModal = () => {
    setEditingTask(null);
    setForm({ title: '', module_id: modules[0]?.id || '', status: 'todo', priority: 'medium' });
    setShowModal(true);
  };
  const openEditModal = (task: TaskResponse) => {
    setEditingTask(task);
    setForm({
      title: task.title,
      description: task.description,
      module_id: task.module_id,
      status: task.status,
      priority: task.priority,
      assignee: task.assignee,
      due_date: task.due_date,
      estimated_hours: task.estimated_hours,
      actual_hours: task.actual_hours,
    });
    setShowModal(true);
  };
  const handleSubmit = async () => {
    try {
      if (editingTask) {
        const updated = await update_task(editingTask.id, form as TaskUpdate);
        setTasks((t) => t.map((x) => (x.id === updated.id ? updated : x)));
        setToast('Task updated successfully');
      } else {
        const created = await create_task(form);
        setTasks((t) => [created, ...t]);
        setToast('Task created successfully');
      }
      setShowModal(false);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async (task: TaskResponse) => {
    if (!window.confirm(`Delete task "${task.title}"?`)) return;
    try {
      await delete_task(task.id);
      setTasks((t) => t.filter((x) => x.id !== task.id));
      setToast('Task deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleInlineStatusChange = async (task: TaskResponse, newStatus: TaskResponse['status']) => {
    try {
      const updated = await update_task(task.id, { status: newStatus });
      setTasks((t) => t.map((x) => (x.id === updated.id ? updated : x)));
      setInlineEdit(null);
      setToast('Status updated');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const columns: Column<TaskResponse>[] = [
    { key: 'task_number', header: 'ID' },
    { key: 'title', header: 'Title' },
    { key: 'module_name', header: 'Module' },
    { key: 'status', header: 'Status', render: (v, row) => (
      inlineEdit === row.id ? (
        <select autoFocus value={String(v)} onChange={(e) => handleInlineStatusChange(row, e.target.value as TaskResponse['status'])} onBlur={() => setInlineEdit(null)}>
          {TASK_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
      ) : (
        <span className={`pill ${statusPillClass(String(v))}`} onClick={(e) => { e.stopPropagation(); setInlineEdit(row.id); }} style={{ cursor: 'pointer' }}>{String(v).replace('_', ' ')}</span>
      )
    )},
    { key: 'priority', header: 'Priority', render: (v) => <span className={`pill ${priorityPillClass(String(v))}`}>{String(v)}</span> },
    { key: 'assignee', header: 'Assignee', render: (v) => v || '-' },
    { key: 'due_date', header: 'Due Date', render: (v) => v ? String(v) : '-' },
    { key: 'is_overdue', header: 'Overdue', render: (v) => v ? <span className="overdue">Yes</span> : '-' },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Tasks</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Add Task</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input type="text" placeholder="Search tasks..." defaultValue={filters.search} onChange={(e) => handleSearchChange(e.target.value, 'search')} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Module</label>
          <select value={filters.module_id || ''} onChange={(e) => handleFilterChange('module_id', e.target.value)}>
            <option value="">All Modules</option>
            {modules.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select value={filters.status || ''} onChange={(e) => handleFilterChange('status', e.target.value)}>
            <option value="">All Statuses</option>
            {TASK_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Priority</label>
          <select value={filters.priority || ''} onChange={(e) => handleFilterChange('priority', e.target.value)}>
            <option value="">All Priorities</option>
            {PRIORITY_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Assignee</label>
          <input type="text" placeholder="Filter by assignee..." defaultValue={filters.assignee} onChange={(e) => handleSearchChange(e.target.value, 'assignee')} />
        </div>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading">Loading tasks...</div>
        ) : error ? (
          <div style={{ color: 'var(--danger)' }}>Error: {error}</div>
        ) : tasks.length === 0 ? (
          <div className="empty-state">
            <p>No tasks found.</p>
            <button className="btn btn-primary" onClick={openCreateModal}>Create First Task</button>
          </div>
        ) : (
          <>
            <DataTable
              data={tasks}
              columns={columns}
              onRowClick={(row) => navigate(`/tasks/${row.id}`)}
              actions={(row) => (
                <div className="actions">
                  <button className="btn btn-icon" onClick={() => openEditModal(row)} title="Edit">✏️</button>
                  <button className="btn btn-icon" onClick={() => handleDelete(row)} title="Delete">🗑️</button>
                </div>
              )}
            />
            <div className="pagination">
              <button className="btn btn-secondary" disabled={page === 1} onClick={() => setFilters((f) => ({ ...f, page: page - 1 }))}>Previous</button>
              <span>Page {page} of {totalPages} ({total} total)</span>
              <button className="btn btn-secondary" disabled={page >= totalPages} onClick={() => setFilters((f) => ({ ...f, page: page + 1 }))}>Next</button>
            </div>
          </>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingTask ? 'Edit Task' : 'Create Task'}</h2>
              <button className="btn btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label>Title *</label>
                <input type="text" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
              </div>
              <div className="form-group">
                <label>Description</label>
                <textarea value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Module *</label>
                <select value={form.module_id} onChange={(e) => setForm({ ...form, module_id: e.target.value })}>
                  <option value="">Select module</option>
                  {modules.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Status</label>
                <select value={form.status || 'todo'} onChange={(e) => setForm({ ...form, status: e.target.value as TaskCreate['status'] })}>
                  {TASK_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Priority</label>
                <select value={form.priority || 'medium'} onChange={(e) => setForm({ ...form, priority: e.target.value as TaskCreate['priority'] })}>
                  {PRIORITY_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Assignee</label>
                <input type="text" value={form.assignee || ''} onChange={(e) => setForm({ ...form, assignee: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Due Date</label>
                <input type="date" value={form.due_date || ''} onChange={(e) => setForm({ ...form, due_date: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Estimated Hours</label>
                <input type="number" min="0" step="0.5" value={form.estimated_hours || ''} onChange={(e) => setForm({ ...form, estimated_hours: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label>Actual Hours</label>
                <input type="number" min="0" step="0.5" value={form.actual_hours || ''} onChange={(e) => setForm({ ...form, actual_hours: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit}>{editingTask ? 'Save' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}