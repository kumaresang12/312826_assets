import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_tasks, create_task, update_task, delete_task, list_modules, list_team_members } from '../api-client';
import type { TaskResponse, TaskCreate, TaskUpdate, TaskListParams, TaskStatus, TaskType, ModuleResponse, TeamMemberResponse } from '../types';
import { TASK_STATUS_OPTIONS, TASK_TYPE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function TasksPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [tasks, setTasks] = useState<TaskResponse[]>([]);
  const [modules, setModules] = useState<ModuleResponse[]>([]);
  const [members, setMembers] = useState<TeamMemberResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [toast, setToast] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskResponse | null>(null);
  const [filters, setFilters] = useState<TaskListParams>({
    search: '',
    module_id: undefined,
    assignee_id: undefined,
    status: (searchParams.get('status') as TaskStatus) || undefined,
    task_type: undefined,
    sort_by: 'created_at',
    order: 'desc',
    page: 1,
    page_size: 20,
  });
  const [form, setForm] = useState<TaskCreate>({
    title: '',
    description: '',
    module_id: '',
    assignee_id: null,
    task_type: 'migration',
    story_points: 3,
    due_date: null,
  });
  const [editForm, setEditForm] = useState<TaskUpdate>({});
  const [statusDropdown, setStatusDropdown] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (params: TaskListParams) => {
    setLoading(true);
    try {
      const res = await list_tasks(params);
      setTasks(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const loadDropdowns = async () => {
    try {
      const [modRes, memRes] = await Promise.all([list_modules({ page_size: 100 }), list_team_members({ page_size: 100 })]);
      setModules(modRes.items);
      setMembers(memRes.items);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  useEffect(() => {
    loadDropdowns();
  }, []);
  useEffect(() => {
    loadData(filters);
  }, [filters]);
  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const timer = setTimeout(() => {
      setFilters(f => ({ ...f, search: value, page: 1 }));
    }, 300);
    setDebounce(timer);
  };
  const handleSort = (key: keyof TaskResponse) => {
    const sortKey = key as TaskListParams['sort_by'];
    if (!['title', 'status', 'due_date', 'story_points', 'created_at'].includes(key as string)) return;
    setFilters(f => ({
      ...f,
      sort_by: sortKey,
      order: f.sort_by === sortKey && f.order === 'asc' ? 'desc' : 'asc',
    }));
  };
  const handleCreate = async () => {
    try {
      await create_task(form);
      setShowModal(false);
      setForm({ title: '', description: '', module_id: '', assignee_id: null, task_type: 'migration', story_points: 3, due_date: null });
      setToast('Task created successfully');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleEdit = async () => {
    if (!editingTask) return;
    try {
      await update_task(editingTask.id, editForm);
      setEditingTask(null);
      setToast('Task updated successfully');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this task?')) return;
    try {
      await delete_task(id);
      setToast('Task deleted successfully');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleStatusChange = async (id: string, status: TaskStatus) => {
    try {
      await update_task(id, { status });
      setStatusDropdown(null);
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openEdit = (task: TaskResponse) => {
    setEditingTask(task);
    setEditForm({
      title: task.title,
      description: task.description || '',
      assignee_id: task.assignee_id,
      task_type: task.task_type,
      status: task.status,
      story_points: task.story_points,
      due_date: task.due_date,
    });
  };
  const getStatusPill = (status: TaskStatus, id: string) => {
    const colors: Record<TaskStatus, string> = {
      todo: 'pill-gray', in_progress: 'pill-blue', review: 'pill-purple', done: 'pill-green', blocked: 'pill-red'
    };
    return (
      <div className="status-dropdown">
        <span className={`pill ${colors[status]}`} onClick={() => setStatusDropdown(statusDropdown === id ? null : id)} style={{ cursor: 'pointer' }}>
          {status.replace('_', ' ')}
        </span>
        {statusDropdown === id && (
          <div className="status-dropdown-menu">
            {TASK_STATUS_OPTIONS.map(s => (
              <div key={s} className="status-dropdown-item" onClick={() => handleStatusChange(id, s)}>{s.replace('_', ' ')}</div>
            ))}
          </div>
        )}
      </div>
    );
  };
  const getTypePill = (type: TaskType) => {
    const colors: Record<TaskType, string> = {
      migration: 'pill-blue', testing: 'pill-purple', documentation: 'pill-teal', bug_fix: 'pill-red', optimization: 'pill-orange'
    };
    return <span className={`pill ${colors[type]}`}>{type.replace('_', ' ')}</span>;
  };
  const columns: Column<TaskResponse>[] = [
    { key: 'task_number', header: 'ID' },
    { key: 'title', header: 'Title', sortable: true },
    { key: 'module_name', header: 'Module' },
    { key: 'assignee_name', header: 'Assignee', render: (v) => v || '-' },
    { key: 'task_type', header: 'Type', render: (_, row) => getTypePill(row.task_type) },
    { key: 'status', header: 'Status', sortable: true, render: (_, row) => getStatusPill(row.status, row.id) },
    { key: 'story_points', header: 'Points', sortable: true },
    { key: 'due_date', header: 'Due Date', sortable: true, render: (v, row) => v ? <span className={row.is_overdue ? 'overdue' : ''}>{v}</span> : '-' },
    { key: 'id', header: 'Actions', sortable: false, render: (_, row) => (
      <div className="actions">
        <button className="btn btn-icon" onClick={() => navigate(`/tasks/${row.id}`)} title="View">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
        </button>
        <button className="btn btn-icon" onClick={() => openEdit(row)} title="Edit">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
        </button>
        <button className="btn btn-icon" onClick={() => handleDelete(row.id)} title="Delete">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
        </button>
      </div>
    )},
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Tasks ({total})</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Add Task</button>
      </div>
      <div className="filters">
        <input type="text" className="filter-input" placeholder="Search tasks..." onChange={(e) => handleSearch(e.target.value)} />
        <select className="filter-select" value={filters.module_id || ''} onChange={(e) => setFilters(f => ({ ...f, module_id: e.target.value || undefined, page: 1 }))}>
          <option value="">All Modules</option>
          {modules.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
        </select>
        <select className="filter-select" value={filters.assignee_id || ''} onChange={(e) => setFilters(f => ({ ...f, assignee_id: e.target.value || undefined, page: 1 }))}>
          <option value="">All Assignees</option>
          {members.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
        </select>
        <select className="filter-select" value={filters.status || ''} onChange={(e) => setFilters(f => ({ ...f, status: e.target.value as TaskStatus || undefined, page: 1 }))}>
          <option value="">All Status</option>
          {TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-select" value={filters.task_type || ''} onChange={(e) => setFilters(f => ({ ...f, task_type: e.target.value as TaskType || undefined, page: 1 }))}>
          <option value="">All Types</option>
          {TASK_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
        </select>
      </div>
      <DataTable data={tasks} columns={columns} loading={loading} onSort={handleSort} sortBy={filters.sort_by as keyof TaskResponse} sortOrder={filters.order} />
      {totalPages > 1 && (
        <div className="pagination">
          <button className="pagination-btn" disabled={page === 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
          <span className="pagination-info">Page {page} of {totalPages}</span>
          <button className="pagination-btn" disabled={page === totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
        </div>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create Task</h2>
              <button className="btn btn-icon" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Title</label>
                <input className="form-input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Module</label>
                <select className="form-select" value={form.module_id} onChange={(e) => setForm({ ...form, module_id: e.target.value })}>
                  <option value="">Select module...</option>
                  {modules.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Assignee</label>
                <select className="form-select" value={form.assignee_id || ''} onChange={(e) => setForm({ ...form, assignee_id: e.target.value || null })}>
                  <option value="">Unassigned</option>
                  {members.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Type</label>
                <select className="form-select" value={form.task_type} onChange={(e) => setForm({ ...form, task_type: e.target.value as TaskType })}>
                  {TASK_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Story Points</label>
                <input type="number" className="form-input" min={1} max={21} value={form.story_points} onChange={(e) => setForm({ ...form, story_points: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Due Date</label>
                <input type="date" className="form-input" value={form.due_date || ''} onChange={(e) => setForm({ ...form, due_date: e.target.value || null })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={!form.title || !form.module_id}>Create</button>
            </div>
          </div>
        </div>
      )}
      {editingTask && (
        <div className="modal-overlay" onClick={() => setEditingTask(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Task</h2>
              <button className="btn btn-icon" onClick={() => setEditingTask(null)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Title</label>
                <input className="form-input" value={editForm.title || ''} onChange={(e) => setEditForm({ ...editForm, title: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={editForm.description || ''} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Assignee</label>
                <select className="form-select" value={editForm.assignee_id || ''} onChange={(e) => setEditForm({ ...editForm, assignee_id: e.target.value || null })}>
                  <option value="">Unassigned</option>
                  {members.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Type</label>
                <select className="form-select" value={editForm.task_type || ''} onChange={(e) => setEditForm({ ...editForm, task_type: e.target.value as TaskType })}>
                  {TASK_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={editForm.status || ''} onChange={(e) => setEditForm({ ...editForm, status: e.target.value as TaskStatus })}>
                  {TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Story Points</label>
                <input type="number" className="form-input" min={1} max={21} value={editForm.story_points || ''} onChange={(e) => setEditForm({ ...editForm, story_points: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Due Date</label>
                <input type="date" className="form-input" value={editForm.due_date || ''} onChange={(e) => setEditForm({ ...editForm, due_date: e.target.value || null })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditingTask(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit}>Save</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}