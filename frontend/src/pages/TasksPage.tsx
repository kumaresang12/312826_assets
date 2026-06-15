import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_tasks, create_task, update_task, delete_task, bulk_update_tasks, bulk_delete_tasks, list_users, list_projects, list_teams } from '../api-client';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import type { TaskResponse, TaskCreateRequest, TaskListParams, UserResponse, ProjectResponse, TeamResponse } from '../types';
import { TASK_STATUS_OPTIONS, TASK_PRIORITY_OPTIONS } from '../types';
const CURRENT_USER_ID = 'demo-user-id';
export default function TasksPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [tasks, setTasks] = useState<TaskResponse[]>([]);
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [teams, setTeams] = useState<TeamResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [filters, setFilters] = useState<TaskListParams>({
    status: searchParams.get('status') as TaskListParams['status'] || undefined,
    is_overdue: searchParams.get('is_overdue') === 'true' || undefined
  });
  const [showModal, setShowModal] = useState(false);
  const [editTask, setEditTask] = useState<TaskResponse | null>(null);
  const [form, setForm] = useState<TaskCreateRequest>({ title: '', description: '', status: 'todo', priority: 'medium', project_id: null, team_id: null, assignee_id: null, due_date: null, estimated_hours: null, created_by_id: CURRENT_USER_ID });
  const [toast, setToast] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadTasks = async () => {
    setLoading(true);
    try {
      const data = await list_tasks({ ...filters, page, page_size: 20 });
      setTasks(data.items);
      setTotalPages(data.meta.total_pages);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const loadOptions = async () => {
    try {
      const [usersData, projectsData, teamsData] = await Promise.all([
        list_users({ page_size: 100 }),
        list_projects({ page_size: 100 }),
        list_teams({ page_size: 100 })
      ]);
      setUsers(usersData.items);
      setProjects(projectsData.items);
      setTeams(teamsData.items);
    } catch (e) {
      console.error(e);
    }
  };
  useEffect(() => { loadOptions(); }, []);
  useEffect(() => {
    if (debounce) clearTimeout(debounce);
    const timeout = setTimeout(() => { loadTasks(); }, 300);
    setDebounce(timeout);
    return () => clearTimeout(timeout);
  }, [filters, page]);
  const handleCreate = async () => {
    try {
      await create_task(form);
      setShowModal(false);
      setForm({ title: '', description: '', status: 'todo', priority: 'medium', project_id: null, team_id: null, assignee_id: null, due_date: null, estimated_hours: null, created_by_id: CURRENT_USER_ID });
      setToast('Task created');
      loadTasks();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleUpdate = async () => {
    if (!editTask) return;
    try {
      await update_task(editTask.id, form);
      setEditTask(null);
      setShowModal(false);
      setToast('Task updated');
      loadTasks();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async (task: TaskResponse) => {
    if (!window.confirm(`Delete task "${task.title}"?`)) return;
    try {
      await delete_task(task.id);
      setToast('Task deleted');
      loadTasks();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleBulkDelete = async () => {
    if (selected.size === 0) return;
    if (!window.confirm(`Delete ${selected.size} tasks?`)) return;
    try {
      await bulk_delete_tasks({ task_ids: Array.from(selected) });
      setSelected(new Set());
      setToast(`${selected.size} tasks deleted`);
      loadTasks();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleStatusChange = async (task: TaskResponse, status: TaskResponse['status']) => {
    try {
      await update_task(task.id, { status });
      loadTasks();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openEdit = (task: TaskResponse) => {
    setEditTask(task);
    setForm({ title: task.title, description: task.description, status: task.status, priority: task.priority, project_id: task.project_id, team_id: task.team_id, assignee_id: task.assignee_id, due_date: task.due_date, estimated_hours: task.estimated_hours, created_by_id: task.created_by_id });
    setShowModal(true);
  };
  const toggleSelect = (id: string) => {
    const newSelected = new Set(selected);
    if (newSelected.has(id)) newSelected.delete(id);
    else newSelected.add(id);
    setSelected(newSelected);
  };
  const columns: Column<TaskResponse>[] = [
    { key: 'id', header: '', render: (_, row) => (
      <input type="checkbox" checked={selected.has(row.id)} onChange={() => toggleSelect(row.id)} onClick={(e) => e.stopPropagation()} />
    )},
    { key: 'task_number', header: '#' },
    { key: 'title', header: 'Title' },
    { key: 'status', header: 'Status', render: (v, row) => (
      <select className="input" style={{ padding: '4px 8px', minWidth: '120px' }} value={String(v)} onChange={(e) => { e.stopPropagation(); handleStatusChange(row, e.target.value as TaskResponse['status']); }} onClick={(e) => e.stopPropagation()}>
        {TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
      </select>
    )},
    { key: 'priority', header: 'Priority', render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'assignee_name', header: 'Assignee', render: (v) => v || '—' },
    { key: 'project_name', header: 'Project', render: (v) => v || '—' },
    { key: 'due_date', header: 'Due Date', render: (v, row) => (
      <span className={row.is_overdue ? 'overdue-badge' : ''}>
        {v ? new Date(String(v)).toLocaleDateString() : '—'}
        {row.is_overdue && ' ⚠️'}
      </span>
    )},
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell">
        <button className="action-btn" onClick={(e) => { e.stopPropagation(); openEdit(row); }}>✏️</button>
        <button className="action-btn danger" onClick={(e) => { e.stopPropagation(); handleDelete(row); }}>🗑️</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">All Tasks</h1>
          <p className="page-subtitle">Manage all tasks</p>
        </div>
        <div style={{ display: 'flex', gap: '12px' }}>
          {selected.size > 0 && (
            <button className="btn btn-danger" onClick={handleBulkDelete}>Delete {selected.size} Selected</button>
          )}
          <button className="btn btn-primary" onClick={() => { setEditTask(null); setForm({ title: '', description: '', status: 'todo', priority: 'medium', project_id: null, team_id: null, assignee_id: null, due_date: null, estimated_hours: null, created_by_id: CURRENT_USER_ID }); setShowModal(true); }}>
            + Create Task
          </button>
        </div>
      </div>
      <div className="filters-bar">
        <div className="filter-group search-input">
          <span className="search-icon">🔍</span>
          <input type="text" className="input" placeholder="Search tasks..." value={filters.search || ''} onChange={(e) => setFilters({ ...filters, search: e.target.value || undefined })} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="input" value={filters.status || ''} onChange={(e) => setFilters({ ...filters, status: e.target.value as TaskListParams['status'] || undefined })}>
            <option value="">All</option>
            {TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Priority</label>
          <select className="input" value={filters.priority || ''} onChange={(e) => setFilters({ ...filters, priority: e.target.value as TaskListParams['priority'] || undefined })}>
            <option value="">All</option>
            {TASK_PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Assignee</label>
          <select className="input" value={filters.assignee_id || ''} onChange={(e) => setFilters({ ...filters, assignee_id: e.target.value || undefined })}>
            <option value="">All</option>
            {users.map(u => <option key={u.id} value={u.id}>{u.full_name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Project</label>
          <select className="input" value={filters.project_id || ''} onChange={(e) => setFilters({ ...filters, project_id: e.target.value || undefined })}>
            <option value="">All</option>
            {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        <DataTable data={tasks} columns={columns} loading={loading} onRowClick={(row) => navigate(`/tasks/${row.id}`)} emptyMessage="No tasks found" />
        <div className="pagination">
          <div className="pagination-info">Page {page} of {totalPages}</div>
          <div className="pagination-controls">
            <button className="btn btn-sm btn-secondary" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>Previous</button>
            <button className="btn btn-sm btn-secondary" onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}>Next</button>
          </div>
        </div>
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editTask ? 'Edit Task' : 'Create Task'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Title</label>
                <input type="text" className="input form-input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="input form-input" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="input form-input" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as TaskCreateRequest['status'] })}>
                    {TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">Priority</label>
                  <select className="input form-input" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as TaskCreateRequest['priority'] })}>
                    {TASK_PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Project</label>
                  <select className="input form-input" value={form.project_id || ''} onChange={(e) => setForm({ ...form, project_id: e.target.value || null })}>
                    <option value="">None</option>
                    {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Team</label>
                  <select className="input form-input" value={form.team_id || ''} onChange={(e) => setForm({ ...form, team_id: e.target.value || null })}>
                    <option value="">None</option>
                    {teams.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Assignee</label>
                  <select className="input form-input" value={form.assignee_id || ''} onChange={(e) => setForm({ ...form, assignee_id: e.target.value || null })}>
                    <option value="">Unassigned</option>
                    {users.map(u => <option key={u.id} value={u.id}>{u.full_name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Due Date</label>
                  <input type="date" className="input form-input" value={form.due_date || ''} onChange={(e) => setForm({ ...form, due_date: e.target.value || null })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Estimated Hours</label>
                <input type="number" step="0.5" min="0" className="input form-input" value={form.estimated_hours || ''} onChange={(e) => setForm({ ...form, estimated_hours: e.target.value ? Number(e.target.value) : null })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={editTask ? handleUpdate : handleCreate}>
                {editTask ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}