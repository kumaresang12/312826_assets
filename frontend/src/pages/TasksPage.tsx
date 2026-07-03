import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_tasks, create_task, update_task, transition_task_status, list_users } from '../api-client';
import type { TaskResponse, TaskListParams, TaskCreate, UserResponse, Status, Priority } from '../types';
import { STATUS_OPTIONS, PRIORITY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function TasksPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [tasks, setTasks] = useState<TaskResponse[]>([]);
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<TaskListParams>({
    search: searchParams.get('search') || '',
    status: (searchParams.get('status') as Status) || undefined,
    priority: (searchParams.get('priority') as Priority) || undefined,
    assignee_id: searchParams.get('assignee_id') || undefined,
    is_overdue: searchParams.get('is_overdue') === 'true' ? true : undefined,
  });
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<TaskCreate>({ title: '', description: '', priority: 'medium', tags: [] });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = useCallback(async (params: TaskListParams, pageNum: number) => {
    setLoading(true);
    try {
      const res = await list_tasks({ ...params, page: pageNum, page_size: 20 });
      setTasks(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => {
    const loadUsers = async () => {
      try { const res = await list_users({ page_size: 100 }); setUsers(res.items); }
      catch { /* ignore */ }
    };
    loadUsers();
  }, []);
  useEffect(() => { loadData(filters, 1); }, [filters, loadData]);
  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => setFilters(f => ({ ...f, search: value || undefined })), 300);
    setDebounce(t);
  };
  const handleCreate = async () => {
    setSaving(true);
    try {
      await create_task({ ...form, tags: form.tags?.length ? form.tags : [] });
      setShowModal(false);
      setForm({ title: '', description: '', priority: 'medium', tags: [] });
      loadData(filters, 1);
      setToast('Task created');
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const handleStatusChange = async (task: TaskResponse, newStatus: Status) => {
    try {
      await transition_task_status(task.id, { new_status: newStatus });
      setTasks(prev => prev.map(t => t.id === task.id ? { ...t, status: newStatus } : t));
      setToast('Status updated');
    } catch (e) { setToast((e as Error).message); }
  };
  const handlePriorityChange = async (task: TaskResponse, newPriority: Priority) => {
    try {
      await update_task(task.id, { priority: newPriority });
      setTasks(prev => prev.map(t => t.id === task.id ? { ...t, priority: newPriority } : t));
      setToast('Priority updated');
    } catch (e) { setToast((e as Error).message); }
  };
  const getStatusClass = (status: Status) => {
    const map: Record<Status, string> = {
      created: 'pill-gray', backlog: 'pill-blue', in_progress: 'pill-yellow',
      in_review: 'pill-purple', blocked: 'pill-red', completed: 'pill-green',
      archived: 'pill-gray', cancelled: 'pill-gray pill-strikethrough'
    };
    return map[status];
  };
  const getPriorityClass = (p: Priority) => {
    const map: Record<Priority, string> = { low: 'pill-gray', medium: 'pill-blue', high: 'pill-orange', critical: 'pill-red' };
    return map[p];
  };
  const formatDeadline = (deadline: string | null, isOverdue: boolean) => {
    if (!deadline) return '—';
    const d = new Date(deadline);
    const now = new Date();
    const diff = d.getTime() - now.getTime();
    const days = Math.ceil(diff / (1000 * 60 * 60 * 24));
    let text = '';
    if (days < 0) text = `Overdue by ${Math.abs(days)}d`;
    else if (days === 0) text = 'Due today';
    else if (days === 1) text = 'Due tomorrow';
    else text = `Due in ${days}d`;
    return (
      <span>
        {text}
        {isOverdue && <span className="overdue-icon"> ⚠️</span>}
      </span>
    );
  };
  const columns: Column<TaskResponse>[] = [
    { key: 'task_number', header: '#' },
    { key: 'title', header: 'Title' },
    { key: 'status', header: 'Status', render: (_, row) => (
      <select
        className="inline-select"
        value={row.status}
        onClick={e => e.stopPropagation()}
        onChange={e => handleStatusChange(row, e.target.value as Status)}
      >
        {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
      </select>
    )},
    { key: 'priority', header: 'Priority', render: (_, row) => (
      <select
        className={`inline-select ${getPriorityClass(row.priority)}`}
        value={row.priority}
        onClick={e => e.stopPropagation()}
        onChange={e => handlePriorityChange(row, e.target.value as Priority)}
      >
        {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
      </select>
    )},
    { key: 'assignee_name', header: 'Assignee', render: v => v || '—' },
    { key: 'deadline', header: 'Deadline', render: (_, row) => formatDeadline(row.deadline, row.is_overdue) },
    { key: 'tags', header: 'Tags', render: (_, row) => (
      <div className="tags-list">
        {row.tags.map(t => <span key={t} className="tag">{t}</span>)}
      </div>
    )},
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Tasks</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Add Task</button>
      </div>
      <div className="filters-bar">
        <input
          className="filter-input"
          placeholder="Search tasks..."
          defaultValue={filters.search}
          onChange={e => handleSearch(e.target.value)}
        />
        <select
          className="filter-select"
          value={filters.status || ''}
          onChange={e => setFilters(f => ({ ...f, status: e.target.value as Status || undefined }))}
        >
          <option value="">All Statuses</option>
          {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select
          className="filter-select"
          value={filters.priority || ''}
          onChange={e => setFilters(f => ({ ...f, priority: e.target.value as Priority || undefined }))}
        >
          <option value="">All Priorities</option>
          {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
        </select>
        <select
          className="filter-select"
          value={filters.assignee_id || ''}
          onChange={e => setFilters(f => ({ ...f, assignee_id: e.target.value || undefined }))}
        >
          <option value="">All Assignees</option>
          {users.map(u => <option key={u.id} value={u.id}>{u.full_name}</option>)}
        </select>
        <label className="filter-checkbox">
          <input
            type="checkbox"
            checked={filters.is_overdue || false}
            onChange={e => setFilters(f => ({ ...f, is_overdue: e.target.checked || undefined }))}
          />
          Overdue only
        </label>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading">Loading tasks...</div>
        ) : tasks.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-title">No tasks found</div>
            <button className="btn btn-primary" onClick={() => setShowModal(true)}>Create Task</button>
          </div>
        ) : (
          <>
            <DataTable
              data={tasks}
              columns={columns}
              keyField="id"
              onRowClick={row => navigate(`/tasks/${row.id}`)}
            />
            <div className="pagination">
              <button
                className="pagination-btn"
                disabled={page <= 1}
                onClick={() => loadData(filters, page - 1)}
              >
                Previous
              </button>
              <span className="pagination-info">Page {page} of {totalPages} ({total} total)</span>
              <button
                className="pagination-btn"
                disabled={page >= totalPages}
                onClick={() => loadData(filters, page + 1)}
              >
                Next
              </button>
            </div>
          </>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Create Task</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="form-group">
              <label className="form-label">Title *</label>
              <input
                className="form-input"
                value={form.title}
                onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea
                className="form-textarea"
                value={form.description || ''}
                onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Priority</label>
              <select
                className="form-select"
                value={form.priority}
                onChange={e => setForm(f => ({ ...f, priority: e.target.value as Priority }))}
              >
                {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Assignee</label>
              <select
                className="form-select"
                value={form.assignee_id || ''}
                onChange={e => setForm(f => ({ ...f, assignee_id: e.target.value || null }))}
              >
                <option value="">Unassigned</option>
                {users.map(u => <option key={u.id} value={u.id}>{u.full_name}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Deadline</label>
              <input
                className="form-input"
                type="datetime-local"
                value={form.deadline ? form.deadline.slice(0, 16) : ''}
                onChange={e => setForm(f => ({ ...f, deadline: e.target.value ? new Date(e.target.value).toISOString() : null }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Tags (comma-separated)</label>
              <input
                className="form-input"
                value={form.tags?.join(', ') || ''}
                onChange={e => setForm(f => ({ ...f, tags: e.target.value.split(',').map(t => t.trim()).filter(Boolean) }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Effort (hours)</label>
              <input
                className="form-input"
                type="number"
                min="0"
                step="0.5"
                value={form.effort_hours ?? ''}
                onChange={e => setForm(f => ({ ...f, effort_hours: e.target.value ? Number(e.target.value) : null }))}
              />
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={saving || !form.title}>
                {saving ? 'Creating...' : 'Create Task'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && (
        <div className="toast" onClick={() => setToast(null)}>{toast}</div>
      )}
    </div>
  );
}