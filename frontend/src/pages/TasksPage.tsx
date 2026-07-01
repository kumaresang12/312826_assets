import { useState, useEffect } from 'react';
import { list_tasks, create_task, update_task, delete_task, list_projects, list_team_members } from '../api-client';
import type { TaskResponse, TaskCreate, TaskUpdate, TaskListParams, ProjectResponse, TeamMemberResponse } from '../types';
import { TASK_STATUS_OPTIONS, TASK_PRIORITY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function TasksPage() {
  const [tasks, setTasks] = useState<TaskResponse[]>([]);
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [members, setMembers] = useState<TeamMemberResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<TaskListParams>({ page: 1, page_size: 20 });
  const [totalPages, setTotalPages] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editTask, setEditTask] = useState<TaskResponse | null>(null);
  const [form, setForm] = useState<TaskCreate>({ title: '', description: '', project_id: '', assignee_id: '', status: 'todo', priority: 'medium', due_date: '' });
  const [saving, setSaving] = useState(false);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadData = async (params: TaskListParams) => {
    setLoading(true);
    try {
      const [taskData, projData, memberData] = await Promise.all([
        list_tasks(params),
        list_projects({ page_size: 100 }),
        list_team_members({ is_active: true, page_size: 100 })
      ]);
      setTasks(taskData.items);
      setTotalPages(taskData.total_pages);
      setProjects(projData.items);
      setMembers(memberData.items);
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

  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => {
      setFilters(f => ({ ...f, search: value || undefined, page: 1 }));
    }, 300);
    setDebounce(t);
  };

  const openCreate = () => {
    setEditTask(null);
    setForm({ title: '', description: '', project_id: projects[0]?.id || '', assignee_id: '', status: 'todo', priority: 'medium', due_date: '' });
    setShowModal(true);
  };

  const openEdit = (task: TaskResponse) => {
    setEditTask(task);
    setForm({
      title: task.title,
      description: task.description || '',
      project_id: task.project_id,
      assignee_id: task.assignee_id || '',
      status: task.status,
      priority: task.priority,
      due_date: task.due_date || ''
    });
    setShowModal(true);
  };

  const handleSubmit = async () => {
    if (!form.title.trim()) { setToast('Title is required'); return; }
    if (!form.project_id) { setToast('Project is required'); return; }
    setSaving(true);
    try {
      const payload: TaskCreate | TaskUpdate = {
        title: form.title,
        description: form.description || null,
        project_id: form.project_id,
        assignee_id: form.assignee_id || null,
        status: form.status,
        priority: form.priority,
        due_date: form.due_date || null
      };
      if (editTask) {
        const updated = await update_task(editTask.id, payload);
        setTasks(t => t.map(x => x.id === updated.id ? updated : x));
        setToast('Task updated');
      } else {
        const created = await create_task(payload as TaskCreate);
        setTasks(t => [created, ...t]);
        setToast('Task created');
      }
      setShowModal(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this task?')) return;
    try {
      await delete_task(id);
      setTasks(t => t.filter(x => x.id !== id));
      setToast('Task deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const columns: Column<TaskResponse>[] = [
    { key: 'task_number', header: '#' },
    { key: 'title', header: 'Title', render: (v, row) => <>{v}{row.is_overdue && <span className="overdue-badge">Overdue</span>}</> },
    { key: 'project_name', header: 'Project' },
    { key: 'assignee_name', header: 'Assignee', render: (v) => v || '-' },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill pill-${v}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'priority', header: 'Priority', render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'due_date', header: 'Due Date', render: (v) => v ? new Date(String(v)).toLocaleDateString() : '-' }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Tasks</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ New Task</button>
      </div>
      <div className="filters-bar">
        <input type="text" className="filter-input" placeholder="Search tasks..." onChange={e => handleSearch(e.target.value)} />
        <select className="filter-input" onChange={e => setFilters(f => ({ ...f, project_id: e.target.value || undefined, page: 1 }))}>
          <option value="">All Projects</option>
          {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <select className="filter-input" onChange={e => setFilters(f => ({ ...f, assignee_id: e.target.value || undefined, page: 1 }))}>
          <option value="">All Assignees</option>
          {members.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
        </select>
        <select className="filter-input" onChange={e => setFilters(f => ({ ...f, status: e.target.value as TaskListParams['status'] || undefined, page: 1 }))}>
          <option value="">All Status</option>
          {TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-input" onChange={e => setFilters(f => ({ ...f, priority: e.target.value as TaskListParams['priority'] || undefined, page: 1 }))}>
          <option value="">All Priority</option>
          {TASK_PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
        </select>
      </div>
      {loading ? (
        <div className="loading"><div className="spinner"></div></div>
      ) : error ? (
        <div className="card"><p style={{ color: 'var(--danger)' }}>Error: {error}</p></div>
      ) : (
        <div className="card">
          <DataTable
            data={tasks}
            columns={columns}
            keyField="id"
            actions={(row) => (
              <>
                <button className="icon-btn" onClick={() => openEdit(row)} title="Edit">✏️</button>
                <button className="icon-btn danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
              </>
            )}
          />
          <div className="pagination">
            <button className="pagination-btn" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Previous</button>
            <span className="pagination-info">Page {filters.page} of {totalPages}</span>
            <button className="pagination-btn" disabled={filters.page === totalPages} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
          </div>
        </div>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editTask ? 'Edit Task' : 'New Task'}</h2>
              <button className="icon-btn" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Title *</label>
                <input className="form-input" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Project *</label>
                <select className="form-select" value={form.project_id} onChange={e => setForm({ ...form, project_id: e.target.value })}>
                  <option value="">Select project</option>
                  {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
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
                <select className="form-select" value={form.status} onChange={e => setForm({ ...form, status: e.target.value as typeof form.status })}>
                  {TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Priority</label>
                <select className="form-select" value={form.priority} onChange={e => setForm({ ...form, priority: e.target.value as typeof form.priority })}>
                  {TASK_PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Due Date</label>
                <input type="date" className="form-input" value={form.due_date || ''} onChange={e => setForm({ ...form, due_date: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}