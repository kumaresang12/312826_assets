import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_tasks, create_task, update_task, delete_task, list_projects, list_users } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { TaskResponse, TaskCreateRequest, TaskListParams, ProjectResponse, UserResponse } from '../types';
import { TASK_STATUS_OPTIONS, TASK_PRIORITY_OPTIONS } from '../types';

const CURRENT_USER_ID = '00000000-0000-0000-0000-000000000001';

export default function TasksPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [tasks, setTasks] = useState<TaskResponse[]>([]);
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<TaskListParams>({
    is_overdue: searchParams.get('is_overdue') === 'true' || undefined,
    due_date_to: searchParams.get('due_date_to') || undefined
  });
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editTask, setEditTask] = useState<TaskResponse | null>(null);
  const [form, setForm] = useState<TaskCreateRequest>({ title: '', project_id: '', created_by_id: CURRENT_USER_ID, priority: 'medium' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    loadTasks();
    loadProjects();
    loadUsers();
  }, [filters, page]);

  const loadTasks = async () => {
    setLoading(true);
    try {
      const res = await list_tasks({ ...filters, page, page_size: 20 });
      setTasks(res.items);
      setTotalPages(res.meta.total_pages);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };

  const loadProjects = async () => {
    try {
      const res = await list_projects({ page_size: 100 });
      setProjects(res.items);
    } catch (e) { console.error(e); }
  };

  const loadUsers = async () => {
    try {
      const res = await list_users({ page_size: 100 });
      setUsers(res.items);
    } catch (e) { console.error(e); }
  };

  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => {
      setFilters({ ...filters, search: value || undefined });
    }, 300));
  };

  const openCreate = () => {
    setEditTask(null);
    setForm({ title: '', project_id: projects[0]?.id || '', created_by_id: CURRENT_USER_ID, priority: 'medium' });
    setShowModal(true);
  };

  const openEdit = (t: TaskResponse) => {
    setEditTask(t);
    setForm({ title: t.title, description: t.description, project_id: t.project_id, created_by_id: t.created_by_id, assignee_id: t.assignee_id, status: t.status, priority: t.priority, due_date: t.due_date, estimated_hours: t.estimated_hours });
    setShowModal(true);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      if (editTask) {
        await update_task(editTask.id, { title: form.title, description: form.description, assignee_id: form.assignee_id, status: form.status, priority: form.priority, due_date: form.due_date, estimated_hours: form.estimated_hours });
        setToast('Task updated');
      } else {
        await create_task(form);
        setToast('Task created');
      }
      setShowModal(false);
      loadTasks();
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };

  const handleDelete = async (t: TaskResponse) => {
    if (!window.confirm(`Delete task "${t.title}"?`)) return;
    try {
      await delete_task(t.id);
      setToast('Task deleted');
      loadTasks();
    } catch (e) { setToast((e as Error).message); }
  };

  const handleStatusChange = async (t: TaskResponse, status: TaskResponse['status']) => {
    try {
      await update_task(t.id, { status });
      loadTasks();
    } catch (e) { setToast((e as Error).message); }
  };

  const handlePriorityChange = async (t: TaskResponse, priority: TaskResponse['priority']) => {
    try {
      await update_task(t.id, { priority });
      loadTasks();
    } catch (e) { setToast((e as Error).message); }
  };

  const columns: Column<TaskResponse>[] = [
    { key: 'task_number', header: '#', render: v => <span style={{ fontFamily: 'monospace', color: 'var(--text-muted)' }}>{String(v)}</span> },
    { key: 'title', header: 'Title', render: (v, r) => (
      <div>
        <span style={{ fontWeight: 500 }}>{String(v)}</span>
        {r.is_overdue && <span style={{ marginLeft: '8px', color: 'var(--accent-red)', fontSize: '12px' }}>⚠️ Overdue</span>}
      </div>
    )},
    { key: 'project', header: 'Project', render: (_, r) => <span style={{ color: 'var(--text-secondary)' }}>{r.project?.name}</span> },
    { key: 'assignee', header: 'Assignee', render: (_, r) => r.assignee ? (
      <div className="user-cell">
        <div className="avatar avatar-sm">{r.assignee.first_name[0]}{r.assignee.last_name[0]}</div>
        <span>{r.assignee.full_name}</span>
      </div>
    ) : <span style={{ color: 'var(--text-muted)' }}>Unassigned</span> },
    { key: 'status', header: 'Status', render: (v, r) => (
      <div className="dropdown-select" onClick={e => e.stopPropagation()}>
        <select className={`pill pill-${v}`} style={{ background: 'inherit', border: 'none', cursor: 'pointer' }} value={String(v)} onChange={e => handleStatusChange(r, e.target.value as TaskResponse['status'])}>
          {TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
      </div>
    )},
    { key: 'priority', header: 'Priority', render: (v, r) => (
      <div className="dropdown-select" onClick={e => e.stopPropagation()}>
        <select className={`pill pill-${v}`} style={{ background: 'inherit', border: 'none', cursor: 'pointer' }} value={String(v)} onChange={e => handlePriorityChange(r, e.target.value as TaskResponse['priority'])}>
          {TASK_PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
        </select>
      </div>
    )},
    { key: 'due_date', header: 'Due', render: v => v ? new Date(String(v)).toLocaleDateString() : '-' },
    { key: 'created_at', header: 'Created', render: v => new Date(String(v)).toLocaleDateString() },
    { key: 'id', header: '', render: (_, r) => (
      <div className="actions-cell" onClick={e => e.stopPropagation()}>
        <button className="btn btn-ghost btn-icon" onClick={() => openEdit(r)}>✏️</button>
        <button className="btn btn-ghost btn-icon" onClick={() => handleDelete(r)}>🗑️</button>
      </div>
    )}
  ];

  return (
    <div>
      <div className="page-header">
        <h2 className="page-header-title">All Tasks</h2>
        <button className="btn btn-primary" onClick={openCreate}>+ New Task</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input className="input input-sm" placeholder="Search tasks..." onChange={e => handleSearch(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Project</label>
          <select className="input input-sm" value={filters.project_id || ''} onChange={e => setFilters({ ...filters, project_id: e.target.value || undefined })}>
            <option value="">All Projects</option>
            {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Assignee</label>
          <select className="input input-sm" value={filters.assignee_id || ''} onChange={e => setFilters({ ...filters, assignee_id: e.target.value || undefined })}>
            <option value="">All</option>
            {users.map(u => <option key={u.id} value={u.id}>{u.full_name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="input input-sm" value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value as TaskListParams['status'] || undefined })}>
            <option value="">All</option>
            {TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Priority</label>
          <select className="input input-sm" value={filters.priority || ''} onChange={e => setFilters({ ...filters, priority: e.target.value as TaskListParams['priority'] || undefined })}>
            <option value="">All</option>
            {TASK_PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">&nbsp;</label>
          <label className="checkbox-label">
            <input type="checkbox" checked={filters.is_overdue || false} onChange={e => setFilters({ ...filters, is_overdue: e.target.checked || undefined })} />
            Overdue Only
          </label>
        </div>
      </div>
      <div className="card">
        <DataTable data={tasks} columns={columns} loading={loading} onRowClick={t => navigate(`/tasks/${t.id}`)} emptyMessage="No tasks found." />
        {totalPages > 1 && (
          <div className="pagination">
            <span className="pagination-info">Page {page} of {totalPages}</span>
            <div className="pagination-controls">
              <button className="pagination-btn" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
              <button className="pagination-btn" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>Next</button>
            </div>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editTask ? 'Edit Task' : 'Create Task'}</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Title <span className="required">*</span></label>
                <input className="form-input" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-input" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value || null })} />
              </div>
              {!editTask && (
                <div className="form-group">
                  <label className="form-label">Project <span className="required">*</span></label>
                  <select className="form-input" value={form.project_id} onChange={e => setForm({ ...form, project_id: e.target.value })}>
                    <option value="">Select Project</option>
                    {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </div>
              )}
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Assignee</label>
                  <select className="form-input" value={form.assignee_id || ''} onChange={e => setForm({ ...form, assignee_id: e.target.value || null })}>
                    <option value="">Unassigned</option>
                    {users.map(u => <option key={u.id} value={u.id}>{u.full_name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Priority</label>
                  <select className="form-input" value={form.priority || 'medium'} onChange={e => setForm({ ...form, priority: e.target.value as TaskCreateRequest['priority'] })}>
                    {TASK_PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
              </div>
              {editTask && (
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-input" value={form.status || 'todo'} onChange={e => setForm({ ...form, status: e.target.value as TaskCreateRequest['status'] })}>
                    {TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
              )}
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Due Date</label>
                  <input className="form-input" type="date" value={form.due_date || ''} onChange={e => setForm({ ...form, due_date: e.target.value || null })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Est. Hours</label>
                  <input className="form-input" type="number" min="0" step="0.5" value={form.estimated_hours || ''} onChange={e => setForm({ ...form, estimated_hours: e.target.value ? Number(e.target.value) : null })} />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSave} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast toast-success" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}