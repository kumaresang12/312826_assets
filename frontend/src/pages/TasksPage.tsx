import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_tasks, create_task, update_task, delete_task, list_modules, list_team_members } from '../api-client';
import type { TaskResponse, TaskCreate, TaskUpdate, TaskListParams, TaskStatus, Priority, ModuleResponse, TeamMemberResponse } from '../types';
import { TASK_STATUS_OPTIONS, PRIORITY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
function getStatusPill(status: TaskStatus) {
  const colors: Record<TaskStatus, string> = { todo: 'pill-gray', in_progress: 'pill-blue', review: 'pill-yellow', done: 'pill-green' };
  return <span className={`pill ${colors[status]}`}>{status.replace('_', ' ')}</span>;
}
function getPriorityPill(priority: Priority) {
  const colors: Record<Priority, string> = { low: 'pill-gray', medium: 'pill-blue', high: 'pill-orange', critical: 'pill-red' };
  return <span className={`pill ${colors[priority]}`}>{priority}</span>;
}
export default function TasksPage() {
  const [searchParams] = useSearchParams();
  const [tasks, setTasks] = useState<TaskResponse[]>([]);
  const [modules, setModules] = useState<ModuleResponse[]>([]);
  const [members, setMembers] = useState<TeamMemberResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const initialStatus = searchParams.get('status') as TaskStatus | undefined;
  const [filters, setFilters] = useState<TaskListParams>({ page: 1, page_size: 20, status: initialStatus || undefined });
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<TaskResponse | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [createForm, setCreateForm] = useState<TaskCreate>({ title: '', module_id: '' });
  const [editForm, setEditForm] = useState<TaskUpdate>({});
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    const loadDropdowns = async () => {
      try {
        const [modRes, memRes] = await Promise.all([
          list_modules({ page_size: 100 }),
          list_team_members({ page_size: 100 }),
        ]);
        setModules(modRes.items);
        setMembers(memRes.items);
      } catch (e) {
        setToast((e as Error).message);
      }
    };
    loadDropdowns();
  }, []);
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
  useEffect(() => {
    loadData(filters);
  }, [filters]);
  const handleSearch = (search: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => setFilters((f) => ({ ...f, search, page: 1 })), 300);
    setDebounce(t);
  };
  const handleCreate = async () => {
    setSaving(true);
    try {
      await create_task(createForm);
      setShowModal(false);
      setCreateForm({ title: '', module_id: '' });
      setToast('Task created');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleEdit = async () => {
    if (!editItem) return;
    setSaving(true);
    try {
      await update_task(editItem.id, editForm);
      setEditItem(null);
      setToast('Task updated');
      loadData(filters);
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
      setToast('Task deleted');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openEdit = (task: TaskResponse) => {
    setEditItem(task);
    setEditForm({
      title: task.title,
      description: task.description ?? '',
      assignee_id: task.assignee_id,
      status: task.status,
      priority: task.priority,
      due_date: task.due_date,
    });
  };
  const columns: Column<TaskResponse>[] = [
    { key: 'task_number', header: 'Task #' },
    { key: 'title', header: 'Title' },
    { key: 'module_name', header: 'Module' },
    { key: 'assignee_name', header: 'Assignee', render: (_, row) => row.assignee_name || '-' },
    { key: 'status', header: 'Status', render: (_, row) => getStatusPill(row.status) },
    { key: 'priority', header: 'Priority', render: (_, row) => getPriorityPill(row.priority) },
    { key: 'due_date', header: 'Due Date', render: (_, row) => row.due_date ? new Date(row.due_date).toLocaleDateString() : '-' },
    {
      key: 'is_overdue',
      header: 'Overdue',
      render: (_, row) => row.is_overdue ? <span className="pill pill-red">Overdue</span> : null,
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="icon-btn" onClick={() => openEdit(row)} title="Edit">✏️</button>
          <button className="icon-btn danger" onClick={() => handleDelete(row.id)} title="Delete">🗑</button>
        </div>
      ),
    },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Tasks</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Add Task</button>
      </div>
      <div className="filters">
        <input className="filter-input" placeholder="Search tasks..." onChange={(e) => handleSearch(e.target.value)} />
        <select className="filter-input" value={filters.module_id ?? ''} onChange={(e) => setFilters((f) => ({ ...f, module_id: e.target.value || undefined, page: 1 }))}>
          <option value="">All Modules</option>
          {modules.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
        </select>
        <select className="filter-input" value={filters.assignee_id ?? ''} onChange={(e) => setFilters((f) => ({ ...f, assignee_id: e.target.value || undefined, page: 1 }))}>
          <option value="">All Assignees</option>
          {members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
        </select>
        <select className="filter-input" value={filters.status ?? ''} onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value as TaskStatus || undefined, page: 1 }))}>
          <option value="">All Status</option>
          {TASK_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-input" value={filters.priority ?? ''} onChange={(e) => setFilters((f) => ({ ...f, priority: e.target.value as Priority || undefined, page: 1 }))}>
          <option value="">All Priority</option>
          {PRIORITY_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}
        </select>
      </div>
      <div className="card">
        <DataTable data={tasks} columns={columns} loading={loading} emptyMessage="No tasks found" />
        {totalPages > 1 && (
          <div className="pagination">
            <button className="pagination-btn" onClick={() => setFilters((f) => ({ ...f, page: page - 1 }))} disabled={page === 1}>Prev</button>
            <span className="pagination-info">Page {page} of {totalPages} ({total} total)</span>
            <button className="pagination-btn" onClick={() => setFilters((f) => ({ ...f, page: page + 1 }))} disabled={page === totalPages}>Next</button>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create Task</h2>
              <button className="icon-btn" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Title</label>
                <input className="form-input" value={createForm.title} onChange={(e) => setCreateForm((f) => ({ ...f, title: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={createForm.description ?? ''} onChange={(e) => setCreateForm((f) => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Module</label>
                <select className="form-select" value={createForm.module_id} onChange={(e) => setCreateForm((f) => ({ ...f, module_id: e.target.value }))}>
                  <option value="">Select module...</option>
                  {modules.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Assignee</label>
                <select className="form-select" value={createForm.assignee_id ?? ''} onChange={(e) => setCreateForm((f) => ({ ...f, assignee_id: e.target.value || null }))}>
                  <option value="">Unassigned</option>
                  {members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Priority</label>
                <select className="form-select" value={createForm.priority ?? 'medium'} onChange={(e) => setCreateForm((f) => ({ ...f, priority: e.target.value as Priority }))}>
                  {PRIORITY_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Due Date</label>
                <input className="form-input" type="date" value={createForm.due_date ?? ''} onChange={(e) => setCreateForm((f) => ({ ...f, due_date: e.target.value || null }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={saving || !createForm.title || !createForm.module_id}>{saving ? 'Saving...' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {editItem && (
        <div className="modal-overlay" onClick={() => setEditItem(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Task</h2>
              <button className="icon-btn" onClick={() => setEditItem(null)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Title</label>
                <input className="form-input" value={editForm.title ?? ''} onChange={(e) => setEditForm((f) => ({ ...f, title: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={editForm.description ?? ''} onChange={(e) => setEditForm((f) => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Assignee</label>
                <select className="form-select" value={editForm.assignee_id ?? ''} onChange={(e) => setEditForm((f) => ({ ...f, assignee_id: e.target.value || null }))}>
                  <option value="">Unassigned</option>
                  {members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Status</label>
                <select className="form-select" value={editForm.status} onChange={(e) => setEditForm((f) => ({ ...f, status: e.target.value as TaskStatus }))}>
                  {TASK_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Priority</label>
                <select className="form-select" value={editForm.priority} onChange={(e) => setEditForm((f) => ({ ...f, priority: e.target.value as Priority }))}>
                  {PRIORITY_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Due Date</label>
                <input className="form-input" type="date" value={editForm.due_date ?? ''} onChange={(e) => setEditForm((f) => ({ ...f, due_date: e.target.value || null }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditItem(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}