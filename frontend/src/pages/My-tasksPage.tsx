import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_my_worklist, create_task, update_task, list_projects, list_users } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { TaskResponse, TaskCreateRequest, WorklistParams, WorklistSummary, ProjectResponse, UserResponse, TaskStatus, TaskPriority } from '../types';
import { TASK_STATUS_OPTIONS, TASK_PRIORITY_OPTIONS } from '../types';

const CURRENT_USER_ID = '00000000-0000-0000-0000-000000000001';

export default function MyTasksPage() {
  const navigate = useNavigate();
  const [tasks, setTasks] = useState<TaskResponse[]>([]);
  const [summary, setSummary] = useState<WorklistSummary | null>(null);
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<WorklistParams>({ user_id: CURRENT_USER_ID });
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<TaskCreateRequest>({ title: '', project_id: '', created_by_id: CURRENT_USER_ID, assignee_id: CURRENT_USER_ID, priority: 'medium' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    loadTasks();
    loadProjects();
    loadUsers();
  }, [filters, page]);

  const loadTasks = async () => {
    setLoading(true);
    try {
      const res = await get_my_worklist({ ...filters, page, page_size: 20 });
      setTasks(res.items);
      setSummary(res.summary);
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

  const openCreate = () => {
    setForm({ title: '', project_id: projects[0]?.id || '', created_by_id: CURRENT_USER_ID, assignee_id: CURRENT_USER_ID, priority: 'medium' });
    setShowModal(true);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await create_task(form);
      setToast('Task created');
      setShowModal(false);
      loadTasks();
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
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
    { key: 'status', header: 'Status', render: (v, r) => (
      <div className="dropdown-select" onClick={e => e.stopPropagation()}>
        <select className={`pill pill-${v}`} style={{ background: 'inherit', border: 'none', cursor: 'pointer' }} value={String(v)} onChange={e => handleStatusChange(r, e.target.value as TaskStatus)}>
          {TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
      </div>
    )},
    { key: 'priority', header: 'Priority', render: (v, r) => (
      <div className="dropdown-select" onClick={e => e.stopPropagation()}>
        <select className={`pill pill-${v}`} style={{ background: 'inherit', border: 'none', cursor: 'pointer' }} value={String(v)} onChange={e => handlePriorityChange(r, e.target.value as TaskPriority)}>
          {TASK_PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
        </select>
      </div>
    )},
    { key: 'due_date', header: 'Due', render: v => v ? new Date(String(v)).toLocaleDateString() : '-' }
  ];

  return (
    <div>
      <div className="page-header">
        <h2 className="page-header-title">My Tasks</h2>
        <div style={{ display: 'flex', gap: '12px' }}>
          <button className="btn btn-secondary" onClick={loadTasks}>🔄 Refresh</button>
          <button className="btn btn-primary" onClick={openCreate}>+ New Task</button>
        </div>
      </div>
      {summary && (
        <div className="stats-grid" style={{ marginBottom: '24px' }}>
          <div className="stat-card">
            <div className="stat-value">{summary.total_tasks}</div>
            <div className="stat-label">Total Tasks</div>
          </div>
          <div className="stat-card">
            <div className="stat-value" style={{ color: 'var(--accent-red)' }}>{summary.overdue_count}</div>
            <div className="stat-label">Overdue</div>
          </div>
          <div className="stat-card">
            <div className="stat-value" style={{ color: 'var(--accent-yellow)' }}>{summary.due_today_count}</div>
            <div className="stat-label">Due Today</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{summary.high_priority_count}</div>
            <div className="stat-label">High Priority</div>
          </div>
        </div>
      )}
      <div className="filter-bar">
        <select className="filter-input" value={filters.status || ''} onChange={e => setFilters({ ...filters, status: (e.target.value || undefined) as TaskStatus | undefined })}>
          <option value="">All Statuses</option>
          {TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-input" value={filters.priority || ''} onChange={e => setFilters({ ...filters, priority: (e.target.value || undefined) as TaskPriority | undefined })}>
          <option value="">All Priorities</option>
          {TASK_PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
        </select>
        <select className="filter-input" value={filters.project_id || ''} onChange={e => setFilters({ ...filters, project_id: e.target.value || undefined })}>
          <option value="">All Projects</option>
          {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
      </div>
      {loading ? (
        <div className="loading-spinner">Loading...</div>
      ) : tasks.length === 0 ? (
        <div className="empty-state">No tasks found.</div>
      ) : (
        <DataTable<TaskResponse> data={tasks} columns={columns} onRowClick={r => navigate(`/tasks/${r.id}`)} />
      )}
      <div className="pagination">
        <button className="btn btn-secondary" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Previous</button>
        <span>Page {page} of {totalPages}</span>
        <button className="btn btn-secondary" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>New Task</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Title *</label>
                <input className="form-input" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-input" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Project *</label>
                <select className="form-input" value={form.project_id} onChange={e => setForm({ ...form, project_id: e.target.value })}>
                  {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Assignee</label>
                <select className="form-input" value={form.assignee_id || ''} onChange={e => setForm({ ...form, assignee_id: e.target.value || undefined })}>
                  <option value="">Unassigned</option>
                  {users.map(u => <option key={u.id} value={u.id}>{u.full_name || u.email}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Priority</label>
                <select className="form-input" value={form.priority || 'medium'} onChange={e => setForm({ ...form, priority: e.target.value as TaskCreateRequest['priority'] })}>
                  {TASK_PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Due Date</label>
                <input className="form-input" type="date" value={form.due_date || ''} onChange={e => setForm({ ...form, due_date: e.target.value || undefined })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSave} disabled={saving || !form.title || !form.project_id}>
                {saving ? 'Saving...' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}<button className="toast-close" onClick={() => setToast(null)}>×</button></div>}
    </div>
  );
}