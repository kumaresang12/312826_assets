import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { get_tasks, create_task, update_task, delete_task, get_projects, get_team_members } from '../api-client';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import type { TaskResponse, TaskCreate, TaskUpdate, TaskListParams, ProjectResponse, TeamMemberResponse } from '../types';
import { TASK_STATUS_OPTIONS, TASK_PRIORITY_OPTIONS } from '../types';
export default function TasksPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [tasks, setTasks] = useState<TaskResponse[]>([]);
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [members, setMembers] = useState<TeamMemberResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<TaskListParams>({
    search: '',
    project_id: searchParams.get('project_id') || undefined,
    status: (searchParams.get('status') as TaskListParams['status']) || undefined,
    priority: undefined,
    assignee_id: undefined,
    page: 1,
    page_size: 20,
  });
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<TaskResponse | null>(null);
  const [form, setForm] = useState<TaskCreate>({ title: '', description: '', project_id: '', assignee_id: null, status: 'todo', priority: 'medium', due_date: null });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    const loadMeta = async () => {
      try {
        const [pRes, mRes] = await Promise.all([get_projects({ page_size: 100 }), get_team_members({ page_size: 100 })]);
        setProjects(pRes.items);
        setMembers(mRes.items);
      } catch (e) {
        setToast((e as Error).message);
      }
    };
    loadMeta();
  }, []);
  useEffect(() => {
    loadData();
  }, [filters]);
  const loadData = async () => {
    setLoading(true);
    try {
      const res = await get_tasks(filters);
      setTasks(res.items);
      setTotal(res.total);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => {
      setFilters((f) => ({ ...f, search: value, page: 1 }));
    }, 300);
    setDebounce(t);
  };
  const openCreate = () => {
    setEditItem(null);
    setForm({ title: '', description: '', project_id: projects[0]?.id || '', assignee_id: null, status: 'todo', priority: 'medium', due_date: null });
    setModalOpen(true);
  };
  const openEdit = (item: TaskResponse, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditItem(item);
    setForm({ title: item.title, description: item.description || '', project_id: item.project_id, assignee_id: item.assignee_id, status: item.status, priority: item.priority, due_date: item.due_date });
    setModalOpen(true);
  };
  const handleSubmit = async () => {
    setSaving(true);
    try {
      if (editItem) {
        const updated = await update_task(editItem.id, form as TaskUpdate);
        setTasks((p) => p.map((x) => (x.id === updated.id ? updated : x)));
        setToast('Task updated');
      } else {
        const created = await create_task(form);
        setTasks((p) => [created, ...p]);
        setTotal((t) => t + 1);
        setToast('Task created');
      }
      setModalOpen(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (item: TaskResponse, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!window.confirm(`Delete task "${item.title}"?`)) return;
    try {
      await delete_task(item.id);
      setTasks((p) => p.filter((x) => x.id !== item.id));
      setTotal((t) => t - 1);
      setToast('Task deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleStatusChange = async (item: TaskResponse, newStatus: TaskResponse['status']) => {
    try {
      const updated = await update_task(item.id, { status: newStatus });
      setTasks((p) => p.map((x) => (x.id === updated.id ? updated : x)));
      setToast('Status updated');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const columns: Column<TaskResponse>[] = [
    { key: 'task_number', header: '#' },
    { key: 'title', header: 'Title', render: (v, row) => <span className={row.is_overdue ? 'overdue' : ''}>{String(v)}</span> },
    { key: 'project_name', header: 'Project' },
    { key: 'assignee_name', header: 'Assignee', render: (v) => String(v || 'Unassigned') },
    {
      key: 'status',
      header: 'Status',
      render: (v, row) => (
        <select className={`pill pill-${v}`} value={String(v)} onClick={(e) => e.stopPropagation()} onChange={(e) => handleStatusChange(row, e.target.value as TaskResponse['status'])} style={{ border: 'none', cursor: 'pointer' }}>
          {TASK_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
      ),
    },
    { key: 'priority', header: 'Priority', render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'due_date', header: 'Due', render: (v) => (v ? new Date(String(v)).toLocaleDateString() : '-') },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions-cell">
          <button className="btn btn-icon" onClick={(e) => openEdit(row, e)}>✏️</button>
          <button className="btn btn-icon" onClick={(e) => handleDelete(row, e)}>🗑️</button>
        </div>
      ),
    },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Tasks</h1>
        <button className="btn btn-primary" onClick={openCreate} disabled={projects.length === 0}>+ New Task</button>
      </div>
      <div className="filters-bar">
        <input className="filter-input" placeholder="Search tasks..." onChange={(e) => handleSearch(e.target.value)} />
        <select className="filter-select" value={filters.project_id || ''} onChange={(e) => setFilters((f) => ({ ...f, project_id: e.target.value || undefined, page: 1 }))}>
          <option value="">All Projects</option>
          {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <select className="filter-select" value={filters.status || ''} onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value as TaskListParams['status'] || undefined, page: 1 }))}>
          <option value="">All Status</option>
          {TASK_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-select" value={filters.priority || ''} onChange={(e) => setFilters((f) => ({ ...f, priority: e.target.value as TaskListParams['priority'] || undefined, page: 1 }))}>
          <option value="">All Priority</option>
          {TASK_PRIORITY_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="filter-select" value={filters.assignee_id || ''} onChange={(e) => setFilters((f) => ({ ...f, assignee_id: e.target.value || undefined, page: 1 }))}>
          <option value="">All Assignees</option>
          {members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
        </select>
      </div>
      {loading ? (
        <div className="loading">Loading...</div>
      ) : tasks.length === 0 ? (
        <div className="card empty-state">
          <div className="empty-state-icon">✅</div>
          <p>No tasks found</p>
          <button className="btn btn-primary" onClick={openCreate} disabled={projects.length === 0} style={{ marginTop: '1rem' }}>Create First Task</button>
        </div>
      ) : (
        <>
          <DataTable data={tasks} columns={columns} keyField="id" onRowClick={(row) => navigate(`/tasks/${row.id}`)} />
          <div className="pagination">
            <div className="pagination-info">Showing {tasks.length} of {total}</div>
            <div className="pagination-controls">
              <button className="btn btn-secondary" disabled={filters.page === 1} onClick={() => setFilters((f) => ({ ...f, page: (f.page || 1) - 1 }))}>Prev</button>
              <button className="btn btn-secondary" disabled={tasks.length < (filters.page_size || 20)} onClick={() => setFilters((f) => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
            </div>
          </div>
        </>
      )}
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Task' : 'New Task'}</h2>
              <button className="btn btn-icon" onClick={() => setModalOpen(false)}>✕</button>
            </div>
            <div className="form-group">
              <label className="form-label">Title *</label>
              <input className="form-input" value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} />
            </div>
            {!editItem && (
              <div className="form-group">
                <label className="form-label">Project *</label>
                <select className="form-select" value={form.project_id} onChange={(e) => setForm((f) => ({ ...f, project_id: e.target.value }))}>
                  {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
            )}
            <div className="form-group">
              <label className="form-label">Assignee</label>
              <select className="form-select" value={form.assignee_id || ''} onChange={(e) => setForm((f) => ({ ...f, assignee_id: e.target.value || null }))}>
                <option value="">Unassigned</option>
                {members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Status</label>
              <select className="form-select" value={form.status || 'todo'} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as TaskCreate['status'] }))}>
                {TASK_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Priority</label>
              <select className="form-select" value={form.priority || 'medium'} onChange={(e) => setForm((f) => ({ ...f, priority: e.target.value as TaskCreate['priority'] }))}>
                {TASK_PRIORITY_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Due Date</label>
              <input className="form-input" type="date" value={form.due_date || ''} onChange={(e) => setForm((f) => ({ ...f, due_date: e.target.value || null }))} />
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving || !form.title || !form.project_id}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}