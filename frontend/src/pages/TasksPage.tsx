import { useState, useEffect } from 'react';
import { list_tasks, create_task, update_task, delete_task, list_modules, list_team_members } from '../api-client';
import type { TaskResponse, TaskCreate, TaskUpdate, TaskListParams, TaskStatus, TaskPriority, ModuleResponse, TeamMemberResponse } from '../types';
import { TASK_STATUS_OPTIONS, TASK_PRIORITY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
const statusPillClass = (s: TaskStatus) => {
  const map: Record<TaskStatus, string> = { todo: 'pill-gray', in_progress: 'pill-blue', review: 'pill-yellow', done: 'pill-green', blocked: 'pill-red' };
  return map[s] || 'pill-gray';
};
const priorityPillClass = (p: TaskPriority) => {
  const map: Record<TaskPriority, string> = { low: 'pill-gray', medium: 'pill-blue', high: 'pill-orange', critical: 'pill-red' };
  return map[p] || 'pill-gray';
};
export default function TasksPage() {
  const [tasks, setTasks] = useState<TaskResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<TaskListParams>({ page: 1, page_size: 20 });
  const [searchInput, setSearchInput] = useState('');
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [modules, setModules] = useState<ModuleResponse[]>([]);
  const [members, setMembers] = useState<TeamMemberResponse[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<TaskResponse | null>(null);
  const [form, setForm] = useState<TaskCreate>({ title: '', module_id: '', status: 'todo', priority: 'medium' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const loadData = async (p: TaskListParams) => {
    setLoading(true);
    try {
      const res = await list_tasks(p);
      setTasks(res.items);
      setTotal(res.total);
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
      console.error('Failed to load dropdowns', e);
    }
  };
  useEffect(() => { loadData(filters); loadDropdowns(); }, []);
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => { setFilters((f) => ({ ...f, search: searchInput || undefined, page: 1 })); }, 300);
    setDebounce(t);
    return () => clearTimeout(t);
  }, [searchInput]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const openCreate = () => { setEditItem(null); setForm({ title: '', module_id: modules[0]?.id || '', status: 'todo', priority: 'medium' }); setModalOpen(true); };
  const openEdit = (t: TaskResponse) => { setEditItem(t); setForm({ title: t.title, description: t.description || '', module_id: t.module_id, assignee_id: t.assignee_id, status: t.status, priority: t.priority, due_date: t.due_date, estimated_hours: t.estimated_hours ?? undefined }); setModalOpen(true); };
  const handleSubmit = async () => {
    setSaving(true);
    try {
      if (editItem) {
        const updated = await update_task(editItem.id, form as TaskUpdate);
        setTasks((ts) => ts.map((t) => (t.id === updated.id ? updated : t)));
        setToast('Task updated');
      } else {
        const created = await create_task(form);
        setTasks((ts) => [created, ...ts]);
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
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this task?')) return;
    try {
      await delete_task(id);
      setTasks((ts) => ts.filter((t) => t.id !== id));
      setTotal((t) => t - 1);
      setToast('Task deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const columns: Column<TaskResponse>[] = [
    { key: 'task_number', header: '#' },
    { key: 'title', header: 'Title' },
    { key: 'module_name', header: 'Module' },
    { key: 'assignee_name', header: 'Assignee', render: (v) => v || '-' },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill ${statusPillClass(v as TaskStatus)}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'priority', header: 'Priority', render: (v) => <span className={`pill ${priorityPillClass(v as TaskPriority)}`}>{v}</span> },
    { key: 'due_date', header: 'Due Date', render: (v, row) => (<span>{v ? new Date(v as string).toLocaleDateString() : '-'}{row.is_overdue && <span className="overdue-icon" title="Overdue">⚠️</span>}</span>) },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Tasks</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Task</button>
      </div>
      <div className="filters">
        <input type="text" className="filter-input" placeholder="Search tasks..." value={searchInput} onChange={(e) => setSearchInput(e.target.value)} />
        <select className="filter-select" value={filters.status || ''} onChange={(e) => setFilters((f) => ({ ...f, status: (e.target.value || undefined) as TaskStatus | undefined, page: 1 }))}>
          <option value="">All Status</option>
          {TASK_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-select" value={filters.priority || ''} onChange={(e) => setFilters((f) => ({ ...f, priority: (e.target.value || undefined) as TaskPriority | undefined, page: 1 }))}>
          <option value="">All Priority</option>
          {TASK_PRIORITY_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}
        </select>
        <select className="filter-select" value={filters.module_id || ''} onChange={(e) => setFilters((f) => ({ ...f, module_id: e.target.value || undefined, page: 1 }))}>
          <option value="">All Modules</option>
          {modules.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
        </select>
        <select className="filter-select" value={filters.assignee_id || ''} onChange={(e) => setFilters((f) => ({ ...f, assignee_id: e.target.value || undefined, page: 1 }))}>
          <option value="">All Assignees</option>
          {members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
        </select>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : (
          <DataTable data={tasks} columns={columns} actions={(row) => (
            <>
              <button className="btn-icon" title="Edit" onClick={() => openEdit(row)}>✏️</button>
              <button className="btn-icon" title="Delete" onClick={() => handleDelete(row.id)}>🗑️</button>
            </>
          )} />
        )}
        {total > (filters.page_size || 20) && (
          <div className="pagination">
            <button className="btn btn-secondary" disabled={filters.page === 1} onClick={() => setFilters((f) => ({ ...f, page: (f.page || 1) - 1 }))}>Prev</button>
            <span className="pagination-info">Page {filters.page} of {Math.ceil(total / (filters.page_size || 20))}</span>
            <button className="btn btn-secondary" disabled={(filters.page || 1) >= Math.ceil(total / (filters.page_size || 20))} onClick={() => setFilters((f) => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
          </div>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Task' : 'Create Task'}</h2>
              <button className="btn-icon" onClick={() => setModalOpen(false)}>✕</button>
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
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Module</label>
                  <select className="form-select" value={form.module_id} onChange={(e) => setForm({ ...form, module_id: e.target.value })}>
                    <option value="">Select module</option>
                    {modules.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Assignee</label>
                  <select className="form-select" value={form.assignee_id || ''} onChange={(e) => setForm({ ...form, assignee_id: e.target.value || null })}>
                    <option value="">Unassigned</option>
                    {members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={form.status || 'todo'} onChange={(e) => setForm({ ...form, status: e.target.value as TaskStatus })}>
                    {TASK_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Priority</label>
                  <select className="form-select" value={form.priority || 'medium'} onChange={(e) => setForm({ ...form, priority: e.target.value as TaskPriority })}>
                    {TASK_PRIORITY_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Due Date</label>
                  <input type="date" className="form-input" value={form.due_date || ''} onChange={(e) => setForm({ ...form, due_date: e.target.value || null })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Estimated Hours</label>
                  <input type="number" className="form-input" min={0} step={0.5} value={form.estimated_hours ?? ''} onChange={(e) => setForm({ ...form, estimated_hours: e.target.value ? Number(e.target.value) : undefined })} />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving || !form.title || !form.module_id}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}