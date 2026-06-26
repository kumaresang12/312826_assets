import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_tasks, create_task, update_task, delete_task, list_projects, list_team_members } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { Task, TaskCreate, TaskUpdate, TaskListParams, TaskStatus, TaskPriority, Project, TeamMember } from '../types';
import { TASK_STATUS_OPTIONS, TASK_PRIORITY_OPTIONS } from '../types';
const statusPillClass: Record<TaskStatus, string> = {
  todo: 'pill-gray',
  in_progress: 'pill-blue',
  review: 'pill-yellow',
  done: 'pill-green',
};
const priorityPillClass: Record<TaskPriority, string> = {
  low: 'pill-gray',
  medium: 'pill-blue',
  high: 'pill-orange',
  urgent: 'pill-red',
};
function formatDate(d: string | null, overdue?: boolean): React.ReactNode {
  if (!d) return '-';
  const formatted = new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  return overdue ? <span className="text-overdue">{formatted}</span> : formatted;
}
export default function TasksPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<Task | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [form, setForm] = useState<TaskCreate>({ title: '', status: 'todo', priority: 'medium', project_id: '', description: null, assignee_id: null, due_date: null });
  const [filters, setFilters] = useState<TaskListParams>({
    search: searchParams.get('search') || '',
    status: (searchParams.get('status') as TaskStatus) || undefined,
    priority: (searchParams.get('priority') as TaskPriority) || undefined,
    project_id: searchParams.get('project_id') || undefined,
    assignee_id: searchParams.get('assignee_id') || undefined,
  });
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [searchInput, setSearchInput] = useState(filters.search || '');
  const pageSize = 20;
  useEffect(() => {
    const loadOptions = async () => {
      try {
        const [pRes, tRes] = await Promise.all([list_projects({ page_size: 100 }), list_team_members({ page_size: 100 })]);
        setProjects(pRes.items);
        setTeamMembers(tRes.items);
      } catch (_) {}
    };
    loadOptions();
  }, []);
  const loadData = async (p: number, f: TaskListParams) => {
    setLoading(true);
    try {
      const res = await list_tasks({ ...f, page: p, page_size: pageSize });
      setTasks(res.items);
      setTotal(res.total);
      setPage(res.page);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData(page, filters);
  }, [page, filters]);
  const showToast = (msg: string, type: 'success' | 'error') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };
  const handleSearchChange = (val: string) => {
    setSearchInput(val);
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => {
      setFilters((prev) => ({ ...prev, search: val }));
      setSearchParams((prev) => { val ? prev.set('search', val) : prev.delete('search'); return prev; });
      setPage(1);
    }, 300);
    setDebounce(t);
  };
  const handleFilter = (key: keyof TaskListParams, val: string) => {
    setFilters((prev) => ({ ...prev, [key]: val || undefined }));
    setSearchParams((prev) => { val ? prev.set(key, val) : prev.delete(key); return prev; });
    setPage(1);
  };
  const openCreate = () => {
    setEditItem(null);
    setForm({ title: '', status: 'todo', priority: 'medium', project_id: projects[0]?.id || '', description: null, assignee_id: null, due_date: null });
    setModalOpen(true);
  };
  const openEdit = (t: Task) => {
    setEditItem(t);
    setForm({ title: t.title, status: t.status, priority: t.priority, project_id: t.project_id, description: t.description, assignee_id: t.assignee_id, due_date: t.due_date });
    setModalOpen(true);
  };
  const handleSave = async () => {
    try {
      if (editItem) {
        const updated = await update_task(editItem.id, form as TaskUpdate);
        setTasks((prev) => prev.map((x) => (x.id === updated.id ? updated : x)));
        showToast('Task updated', 'success');
      } else {
        const created = await create_task(form);
        setTasks((prev) => [created, ...prev]);
        showToast('Task created', 'success');
      }
      setModalOpen(false);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleDelete = async (t: Task) => {
    if (!window.confirm('Delete this task?')) return;
    try {
      await delete_task(t.id);
      setTasks((prev) => prev.filter((x) => x.id !== t.id));
      showToast('Task deleted', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const columns: Column<Task>[] = [
    { key: 'title', header: 'Title' },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill ${statusPillClass[v as TaskStatus]}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'priority', header: 'Priority', render: (v) => <span className={`pill ${priorityPillClass[v as TaskPriority]}`}>{String(v)}</span> },
    { key: 'project_name', header: 'Project', render: (v) => v || '-' },
    { key: 'assignee_name', header: 'Assignee', render: (v) => v || '-' },
    { key: 'due_date', header: 'Due Date', render: (v, row) => formatDate(v as string | null, row.is_overdue) },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions-cell">
          <button className="btn btn-icon" onClick={() => openEdit(row)}>✏️</button>
          <button className="btn btn-icon" onClick={() => handleDelete(row)}>🗑️</button>
        </div>
      ),
    },
  ];
  const totalPages = Math.ceil(total / pageSize);
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Tasks</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ New Task</button>
      </div>
      <div className="filters-bar">
        <input type="text" className="filter-input" placeholder="Search tasks..." value={searchInput} onChange={(e) => handleSearchChange(e.target.value)} />
        <select className="filter-select" value={filters.project_id || ''} onChange={(e) => handleFilter('project_id', e.target.value)}>
          <option value="">All Projects</option>
          {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <select className="filter-select" value={filters.status || ''} onChange={(e) => handleFilter('status', e.target.value)}>
          <option value="">All Statuses</option>
          {TASK_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-select" value={filters.priority || ''} onChange={(e) => handleFilter('priority', e.target.value)}>
          <option value="">All Priorities</option>
          {TASK_PRIORITY_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}
        </select>
        <select className="filter-select" value={filters.assignee_id || ''} onChange={(e) => handleFilter('assignee_id', e.target.value)}>
          <option value="">All Assignees</option>
          {teamMembers.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
        </select>
      </div>
      <div className="card">
        <DataTable data={tasks} columns={columns} loading={loading} emptyMessage="No tasks found. Create your first task to get started." />
        {totalPages > 1 && (
          <div className="pagination">
            <button className="page-btn" disabled={page === 1} onClick={() => setPage(page - 1)}>Prev</button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).slice(0, 5).map((p) => (
              <button key={p} className={`page-btn ${p === page ? 'active' : ''}`} onClick={() => setPage(p)}>{p}</button>
            ))}
            <button className="page-btn" disabled={page === totalPages} onClick={() => setPage(page + 1)}>Next</button>
          </div>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Task' : 'New Task'}</h2>
              <button className="btn btn-icon" onClick={() => setModalOpen(false)}>✕</button>
            </div>
            <div className="form-group">
              <label className="form-label">Title *</label>
              <input className="form-input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value || null })} />
            </div>
            <div className="form-group">
              <label className="form-label">Project *</label>
              <select className="form-select" value={form.project_id} onChange={(e) => setForm({ ...form, project_id: e.target.value })}>
                <option value="">Select project</option>
                {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Status *</label>
              <select className="form-select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as TaskStatus })}>
                {TASK_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Priority *</label>
              <select className="form-select" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as TaskPriority })}>
                {TASK_PRIORITY_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Assignee</label>
              <select className="form-select" value={form.assignee_id || ''} onChange={(e) => setForm({ ...form, assignee_id: e.target.value || null })}>
                <option value="">Unassigned</option>
                {teamMembers.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Due Date</label>
              <input type="date" className="form-input" value={form.due_date || ''} onChange={(e) => setForm({ ...form, due_date: e.target.value || null })} />
            </div>
            <div className="modal-actions">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSave}>Save</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}