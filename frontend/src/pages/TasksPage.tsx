import { useState, useEffect } from 'react';
import { list_tasks, list_modules, create_task, update_task, delete_task } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { TaskResponse, TaskCreate, TaskUpdate, TaskListParams, ModuleResponse, TaskPriority, TaskStatus } from '../types';
import { TASK_PRIORITY_OPTIONS, TASK_STATUS_OPTIONS } from '../types';
const priorityPillClass = (p: TaskPriority) => {
  const map: Record<TaskPriority, string> = { low: 'pill-gray', medium: 'pill-blue', high: 'pill-orange', critical: 'pill-red' };
  return map[p] || 'pill-gray';
};
const statusPillClass = (s: TaskStatus) => {
  const map: Record<TaskStatus, string> = { todo: 'pill-gray', in_progress: 'pill-blue', blocked: 'pill-red', done: 'pill-green' };
  return map[s] || 'pill-gray';
};
export default function TasksPage() {
  const [tasks, setTasks] = useState<TaskResponse[]>([]);
  const [modules, setModules] = useState<ModuleResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<TaskListParams>({ sort_by: 'due_date', order: 'asc', page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskResponse | null>(null);
  const [form, setForm] = useState<TaskCreate>({ module_id: '', title: '', priority: 'medium' });
  const [editForm, setEditForm] = useState<TaskUpdate>({});
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (params: TaskListParams) => {
    setLoading(true);
    try {
      const [res, mods] = await Promise.all([list_tasks(params), list_modules({ page_size: 100 })]);
      setTasks(res.items);
      setTotal(res.total);
      setModules(mods.items);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleSearchChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => setFilters((f) => ({ ...f, search: value, page: 1 })), 300);
    setDebounce(t);
  };
  const handleSort = (key: string) => {
    setFilters((f) => ({ ...f, sort_by: key as TaskListParams['sort_by'], order: f.sort_by === key && f.order === 'asc' ? 'desc' : 'asc' }));
  };
  const handleCreate = async () => {
    try {
      await create_task(form);
      setShowModal(false);
      setForm({ module_id: '', title: '', priority: 'medium' });
      setToast('Task created');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const handleUpdate = async () => {
    if (!editingTask) return;
    try {
      await update_task(editingTask.id, editForm);
      setEditingTask(null);
      setToast('Task updated');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure?')) return;
    try { await delete_task(id); setToast('Task deleted'); loadData(filters); } catch (e) { setToast((e as Error).message); }
  };
  const handleInlineStatusChange = async (task: TaskResponse, newStatus: TaskStatus) => {
    try {
      await update_task(task.id, { status: newStatus });
      setToast('Status updated');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const columns: Column<TaskResponse>[] = [
    { key: 'title', header: 'Title' },
    { key: 'module_name', header: 'Module' },
    { key: 'priority', header: 'Priority', render: (v) => <span className={`pill ${priorityPillClass(v as TaskPriority)}`}>{String(v)}</span> },
    { key: 'status', header: 'Status', render: (v, row) => (
      <select className={`inline-select pill ${statusPillClass(v as TaskStatus)}`} value={String(v)} onChange={(e) => handleInlineStatusChange(row, e.target.value as TaskStatus)}>
        {TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_',' ')}</option>)}
      </select>
    )},
    { key: 'due_date', header: 'Due Date', render: (v) => v ? new Date(String(v)).toLocaleDateString() : '-' },
    { key: 'assignee', header: 'Assignee', render: (v) => v || '-' },
    { key: 'is_overdue', header: 'Overdue', render: (v) => v ? <span className="pill pill-red">Yes</span> : <span className="pill pill-gray">No</span> },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="icon-btn" onClick={() => { setEditingTask(row); setEditForm({ title: row.title, description: row.description, priority: row.priority, status: row.status, due_date: row.due_date, assignee: row.assignee }); }}>✏️</button>
        <button className="icon-btn danger" onClick={() => handleDelete(row.id)}>🗑️</button>
      </div>
    )},
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Tasks</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Add Task</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input className="input" placeholder="Search tasks..." onChange={(e) => handleSearchChange(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Module</label>
          <select className="select" value={filters.module_id ?? ''} onChange={(e) => setFilters((f) => ({ ...f, module_id: e.target.value || undefined, page: 1 }))}>
            <option value="">All Modules</option>
            {modules.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Priority</label>
          <select className="select" value={filters.priority ?? ''} onChange={(e) => setFilters((f) => ({ ...f, priority: (e.target.value as TaskPriority) || undefined, page: 1 }))}>
            <option value="">All Priorities</option>
            {TASK_PRIORITY_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="select" value={filters.status ?? ''} onChange={(e) => setFilters((f) => ({ ...f, status: (e.target.value as TaskStatus) || undefined, page: 1 }))}>
            <option value="">All Statuses</option>
            {TASK_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
      </div>
      {error && <div className="error">{error}</div>}
      {loading ? <div className="loading">Loading...</div> : (
        <div className="card">
          <DataTable data={tasks} columns={columns} sortBy={filters.sort_by} sortOrder={filters.order} onSort={handleSort} rowClassName={(row) => row.is_overdue ? 'row-overdue' : ''} />
          <div className="pagination">
            <button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => setFilters((f) => ({ ...f, page: (f.page || 1) - 1 }))}>Previous</button>
            <span className="pagination-info">Page {filters.page} of {Math.ceil(total / (filters.page_size || 20))}</span>
            <button className="btn btn-secondary btn-sm" disabled={(filters.page || 1) * (filters.page_size || 20) >= total} onClick={() => setFilters((f) => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
          </div>
        </div>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Add Task</h2><button className="modal-close" onClick={() => setShowModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Module</label><select className="form-select" value={form.module_id} onChange={(e) => setForm({ ...form, module_id: e.target.value })}><option value="">Select module...</option>{modules.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}</select></div>
              <div className="form-group"><label className="form-label required">Title</label><input className="form-input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="textarea" value={form.description ?? ''} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
              <div className="form-group"><label className="form-label required">Priority</label><select className="form-select" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as TaskPriority })}>{TASK_PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Due Date</label><input className="form-input" type="date" value={form.due_date ?? ''} onChange={(e) => setForm({ ...form, due_date: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Assignee</label><input className="form-input" value={form.assignee ?? ''} onChange={(e) => setForm({ ...form, assignee: e.target.value })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleCreate} disabled={!form.module_id || !form.title}>Create</button></div>
          </div>
        </div>
      )}
      {editingTask && (
        <div className="modal-overlay" onClick={() => setEditingTask(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Edit Task</h2><button className="modal-close" onClick={() => setEditingTask(null)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Title</label><input className="form-input" value={editForm.title ?? ''} onChange={(e) => setEditForm({ ...editForm, title: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="textarea" value={editForm.description ?? ''} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} /></div>
              <div className="form-group"><label className="form-label required">Priority</label><select className="form-select" value={editForm.priority ?? 'medium'} onChange={(e) => setEditForm({ ...editForm, priority: e.target.value as TaskPriority })}>{TASK_PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}</select></div>
              <div className="form-group"><label className="form-label required">Status</label><select className="form-select" value={editForm.status ?? 'todo'} onChange={(e) => setEditForm({ ...editForm, status: e.target.value as TaskStatus })}>{TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_',' ')}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Due Date</label><input className="form-input" type="date" value={editForm.due_date ?? ''} onChange={(e) => setEditForm({ ...editForm, due_date: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Assignee</label><input className="form-input" value={editForm.assignee ?? ''} onChange={(e) => setEditForm({ ...editForm, assignee: e.target.value })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setEditingTask(null)}>Cancel</button><button className="btn btn-primary" onClick={handleUpdate}>Save</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}