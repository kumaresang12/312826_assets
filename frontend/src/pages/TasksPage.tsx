import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_tasks, create_task, update_task, delete_task, list_projects, list_team_members } from '../api-client';
import type { Task, TaskCreate, TaskUpdate, TaskListParams, TaskStatus, Priority, Project, TeamMember } from '../types';
import { TASK_STATUS_OPTIONS, PRIORITY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function TasksPage() {
  const [searchParams] = useSearchParams();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [filters, setFilters] = useState<TaskListParams>({
    search: '',
    project_id: searchParams.get('project_id') || undefined,
    status: (searchParams.get('status') as TaskStatus) || undefined,
    priority: (searchParams.get('priority') as Priority) || undefined,
    assignee_id: searchParams.get('assignee_id') || undefined,
    due_before: searchParams.get('due_before') || undefined
  });
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<Task | null>(null);
  const [form, setForm] = useState<TaskCreate>({ title: '', description: '', project_id: '', status: 'todo', priority: 'medium', due_date: '', assignee_id: '' });
  const [submitting, setSubmitting] = useState(false);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [statusDropdown, setStatusDropdown] = useState<string | null>(null);
  useEffect(() => {
    const loadOptions = async () => {
      try {
        const [pRes, mRes] = await Promise.all([list_projects({ page_size: 100 }), list_team_members({ page_size: 100 })]);
        setProjects(pRes.items);
        setMembers(mRes.items);
      } catch { /* ignore */ }
    };
    loadOptions();
  }, []);
  const loadData = async (params: TaskListParams) => {
    setLoading(true);
    try {
      const res = await list_tasks({ ...params, page, page_size: 20 });
      setTasks(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(filters); }, [filters, page]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleSearchChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => { setFilters(f => ({ ...f, search: value })); setPage(1); }, 300));
  };
  const openCreate = () => { setEditItem(null); setForm({ title: '', description: '', project_id: projects[0]?.id || '', status: 'todo', priority: 'medium', due_date: '', assignee_id: '' }); setShowModal(true); };
  const openEdit = (item: Task) => { setEditItem(item); setForm({ title: item.title, description: item.description, project_id: item.project_id, status: item.status, priority: item.priority, due_date: item.due_date || '', assignee_id: item.assignee_id || '' }); setShowModal(true); };
  const handleSubmit = async () => {
    if (!form.title.trim() || !form.project_id) return;
    setSubmitting(true);
    try {
      const payload = { ...form, assignee_id: form.assignee_id || null, due_date: form.due_date || null };
      if (editItem) {
        const updated = await update_task(editItem.id, payload as TaskUpdate);
        setTasks(prev => prev.map(t => t.id === updated.id ? updated : t));
        setToast('Task updated!');
      } else {
        await create_task(payload);
        setToast('Task created!');
        loadData(filters);
      }
      setShowModal(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this task?')) return;
    try {
      await delete_task(id);
      setTasks(prev => prev.filter(t => t.id !== id));
      setToast('Task deleted!');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleStatusUpdate = async (task: Task, newStatus: TaskStatus) => {
    try {
      const updated = await update_task(task.id, { status: newStatus });
      setTasks(prev => prev.map(t => t.id === updated.id ? updated : t));
      setToast('Status updated!');
    } catch (e) {
      setToast((e as Error).message);
    }
    setStatusDropdown(null);
  };
  const getStatusPill = (status: TaskStatus) => {
    const classes: Record<TaskStatus, string> = { todo: 'pill-gray', in_progress: 'pill-blue', in_review: 'pill-purple', done: 'pill-green' };
    return <span className={`pill ${classes[status]}`}>{status}</span>;
  };
  const getPriorityPill = (priority: Priority) => {
    const classes: Record<Priority, string> = { low: 'pill-gray', medium: 'pill-blue', high: 'pill-orange', urgent: 'pill-red' };
    return <span className={`pill ${classes[priority]}`}>{priority}</span>;
  };
  const columns: Column<Task>[] = [
    { key: 'task_number', header: '#', render: (v) => String(v) },
    { key: 'title', header: 'Title', render: (v) => String(v) },
    { key: 'project_name', header: 'Project', render: (v) => String(v) },
    { key: 'assignee_name', header: 'Assignee', render: (v) => v ? String(v) : <span style={{ color: 'var(--text-secondary)' }}>Unassigned</span> },
    { key: 'priority', header: 'Priority', render: (v) => getPriorityPill(v as Priority) },
    { key: 'status', header: 'Status', render: (_, row) => (
      <div style={{ position: 'relative' }}>
        <button className={`pill ${({ todo: 'pill-gray', in_progress: 'pill-blue', in_review: 'pill-purple', done: 'pill-green' })[row.status]}`} style={{ cursor: 'pointer', border: 'none' }} onClick={e => { e.stopPropagation(); setStatusDropdown(statusDropdown === row.id ? null : row.id); }}>
          {row.status} ▾
        </button>
        {statusDropdown === row.id && (
          <div style={{ position: 'absolute', top: '100%', left: 0, background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', boxShadow: 'var(--shadow-lg)', zIndex: 10 }}>
            {TASK_STATUS_OPTIONS.map(s => (
              <div key={s} style={{ padding: '8px 16px', cursor: 'pointer', whiteSpace: 'nowrap' }} onClick={e => { e.stopPropagation(); handleStatusUpdate(row, s); }}>{s}</div>
            ))}
          </div>
        )}
      </div>
    )},
    { key: 'due_date', header: 'Due Date', render: (v, row) => v ? <span className={row.is_overdue ? 'overdue' : ''}>{new Date(v as string).toLocaleDateString()}</span> : '—' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="action-btn" onClick={e => { e.stopPropagation(); openEdit(row); }}>✏️</button>
        <button className="action-btn delete" onClick={e => { e.stopPropagation(); handleDelete(row.id); }}>🗑️</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Tasks</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ New Task</button>
      </div>
      <div className="filters">
        <input className="filter-input" placeholder="Search tasks..." onChange={e => handleSearchChange(e.target.value)} />
        <select className="filter-select" value={filters.project_id || ''} onChange={e => { setFilters(f => ({ ...f, project_id: e.target.value || undefined })); setPage(1); }}>
          <option value="">All Projects</option>
          {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <select className="filter-select" value={filters.status || ''} onChange={e => { setFilters(f => ({ ...f, status: e.target.value as TaskStatus || undefined })); setPage(1); }}>
          <option value="">All Statuses</option>
          {TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="filter-select" value={filters.priority || ''} onChange={e => { setFilters(f => ({ ...f, priority: e.target.value as Priority || undefined })); setPage(1); }}>
          <option value="">All Priorities</option>
          {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
        </select>
        <select className="filter-select" value={filters.assignee_id || ''} onChange={e => { setFilters(f => ({ ...f, assignee_id: e.target.value || undefined })); setPage(1); }}>
          <option value="">All Assignees</option>
          {members.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
        </select>
      </div>
      {loading ? <div className="loading">Loading...</div> : error ? <div className="empty-state"><div className="empty-state-text">{error}</div></div> : tasks.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-title">No tasks found</div>
          <div className="empty-state-text">Create your first task to get started.</div>
          <button className="btn btn-primary" onClick={openCreate}>+ New Task</button>
        </div>
      ) : (
        <>
          <DataTable<Task> data={tasks} columns={columns} />
          {totalPages > 1 && (
            <div className="pagination">
              <button className="pagination-btn" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Prev</button>
              <span className="pagination-info">Page {page} of {totalPages} ({total} items)</span>
              <button className="pagination-btn" disabled={page === totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
            </div>
          )}
        </>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Task' : 'New Task'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Title *</label>
                <input className="form-input" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Project *</label>
                <select className="form-select" value={form.project_id} onChange={e => setForm({ ...form, project_id: e.target.value })}>
                  <option value="">Select project</option>
                  {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Assignee</label>
                <select className="form-select" value={form.assignee_id || ''} onChange={e => setForm({ ...form, assignee_id: e.target.value })}>
                  <option value="">Unassigned</option>
                  {members.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={form.status} onChange={e => setForm({ ...form, status: e.target.value as TaskStatus })}>
                  {TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Priority</label>
                <select className="form-select" value={form.priority} onChange={e => setForm({ ...form, priority: e.target.value as Priority })}>
                  {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Due Date</label>
                <input type="date" className="form-input" value={form.due_date || ''} onChange={e => setForm({ ...form, due_date: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}