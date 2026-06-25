import { useState, useEffect } from 'react';
import { list_tasks, create_task, update_task, delete_task, list_modules, list_team_members } from '../api-client';
import type { TaskResponse, TaskCreate, TaskUpdate, TaskListParams, TaskStatus, Priority, ModuleResponse, TeamMemberResponse } from '../types';
import { TASK_STATUS_OPTIONS, PRIORITY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
const statusColors: Record<TaskStatus, string> = { todo: 'pill-gray', in_progress: 'pill-blue', in_review: 'pill-yellow', completed: 'pill-green', blocked: 'pill-red' };
const priorityColors: Record<Priority, string> = { critical: 'pill-red', high: 'pill-orange', medium: 'pill-yellow', low: 'pill-gray' };
export default function TasksPage() {
  const [tasks, setTasks] = useState<TaskResponse[]>([]);
  const [modules, setModules] = useState<ModuleResponse[]>([]);
  const [members, setMembers] = useState<TeamMemberResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ msg: string; type: string } | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [editItem, setEditItem] = useState<TaskResponse | null>(null);
  const [filters, setFilters] = useState<TaskListParams>({});
  const [createForm, setCreateForm] = useState<TaskCreate>({ title: '', module_id: '', priority: 'medium' });
  const [editForm, setEditForm] = useState<TaskUpdate>({});
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const showToast = (msg: string, type = 'success') => { setToast({ msg, type }); setTimeout(() => setToast(null), 3000); };
  const loadTasks = async (params: TaskListParams) => {
    setLoading(true);
    try {
      const res = await list_tasks(params);
      setTasks(res.items);
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setLoading(false); }
  };
  const loadDropdowns = async () => {
    try {
      const [modRes, memRes] = await Promise.all([list_modules({ page_size: 100 }), list_team_members({ page_size: 100 })]);
      setModules(modRes.items);
      setMembers(memRes.items);
    } catch (e) { console.error(e); }
  };
  useEffect(() => { loadDropdowns(); }, []);
  useEffect(() => { loadTasks(filters); }, [filters]);
  const handleSearchChange = (val: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => setFilters(f => ({ ...f, search: val || undefined })), 300));
  };
  const handleCreate = async () => {
    try {
      await create_task(createForm);
      showToast('Task created');
      setShowCreate(false);
      setCreateForm({ title: '', module_id: '', priority: 'medium' });
      loadTasks(filters);
    } catch (e) { showToast((e as Error).message, 'error'); }
  };
  const handleEdit = async () => {
    if (!editItem) return;
    try {
      await update_task(editItem.id, editForm);
      showToast('Task updated');
      setEditItem(null);
      loadTasks(filters);
    } catch (e) { showToast((e as Error).message, 'error'); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this task?')) return;
    try {
      await delete_task(id);
      showToast('Task deleted');
      loadTasks(filters);
    } catch (e) { showToast((e as Error).message, 'error'); }
  };
  const openEdit = (t: TaskResponse) => {
    setEditItem(t);
    setEditForm({ title: t.title, description: t.description || '', module_id: t.module_id, assignee_id: t.assignee_id, status: t.status, priority: t.priority, estimated_hours: t.estimated_hours || undefined, actual_hours: t.actual_hours, due_date: t.due_date || '' });
  };
  const columns: Column<TaskResponse>[] = [
    { key: 'task_number', header: '#' },
    { key: 'title', header: 'Title' },
    { key: 'module_name', header: 'Module' },
    { key: 'assignee_name', header: 'Assignee', render: (_, r) => r.assignee_name || '-' },
    { key: 'status', header: 'Status', render: (_, r) => <span className={`pill ${statusColors[r.status]}`}>{r.status.replace('_', ' ')}</span> },
    { key: 'priority', header: 'Priority', render: (_, r) => <span className={`pill ${priorityColors[r.priority]}`}>{r.priority}</span> },
    { key: 'due_date', header: 'Due Date', render: (_, r) => <span>{r.due_date || '-'}{r.is_overdue && <span className="pill pill-red" style={{ marginLeft: '0.5rem' }}>Overdue</span>}</span> },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Tasks</h1>
        <button className="btn btn-primary" onClick={() => setShowCreate(true)}>+ Add Task</button>
      </div>
      <div className="filters">
        <input type="text" className="filter-input" placeholder="Search..." onChange={e => handleSearchChange(e.target.value)} />
        <select className="filter-select" value={filters.module_id || ''} onChange={e => setFilters(f => ({ ...f, module_id: e.target.value || undefined }))}>
          <option value="">All Modules</option>
          {modules.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
        </select>
        <select className="filter-select" value={filters.assignee_id || ''} onChange={e => setFilters(f => ({ ...f, assignee_id: e.target.value || undefined }))}>
          <option value="">All Assignees</option>
          {members.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
        </select>
        <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: (e.target.value as TaskStatus) || undefined }))}>
          <option value="">All Status</option>
          {TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-select" value={filters.priority || ''} onChange={e => setFilters(f => ({ ...f, priority: (e.target.value as Priority) || undefined }))}>
          <option value="">All Priority</option>
          {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
        </select>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : (
          <DataTable data={tasks} columns={columns} actions={t => (
            <div className="actions">
              <button className="btn-icon" onClick={() => openEdit(t)}>✏️</button>
              <button className="btn-icon danger" onClick={() => handleDelete(t.id)}>🗑️</button>
            </div>
          )} />
        )}
      </div>
      {showCreate && (
        <div className="modal-overlay" onClick={() => setShowCreate(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">Create Task</span><button className="btn-icon" onClick={() => setShowCreate(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Title</label><input className="form-input" value={createForm.title} onChange={e => setCreateForm({ ...createForm, title: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={createForm.description || ''} onChange={e => setCreateForm({ ...createForm, description: e.target.value })} /></div>
              <div className="form-group"><label className="form-label required">Module</label><select className="form-select" value={createForm.module_id} onChange={e => setCreateForm({ ...createForm, module_id: e.target.value })}><option value="">Select module...</option>{modules.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Assignee</label><select className="form-select" value={createForm.assignee_id || ''} onChange={e => setCreateForm({ ...createForm, assignee_id: e.target.value || null })}><option value="">Unassigned</option>{members.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}</select></div>
              <div className="form-group"><label className="form-label required">Priority</label><select className="form-select" value={createForm.priority || 'medium'} onChange={e => setCreateForm({ ...createForm, priority: e.target.value as Priority })}>{PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Estimated Hours</label><input type="number" className="form-input" value={createForm.estimated_hours || ''} onChange={e => setCreateForm({ ...createForm, estimated_hours: e.target.value ? Number(e.target.value) : undefined })} /></div>
              <div className="form-group"><label className="form-label">Due Date</label><input type="date" className="form-input" value={createForm.due_date || ''} onChange={e => setCreateForm({ ...createForm, due_date: e.target.value })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button><button className="btn btn-primary" onClick={handleCreate}>Create</button></div>
          </div>
        </div>
      )}
      {editItem && (
        <div className="modal-overlay" onClick={() => setEditItem(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">Edit Task</span><button className="btn-icon" onClick={() => setEditItem(null)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Title</label><input className="form-input" value={editForm.title || ''} onChange={e => setEditForm({ ...editForm, title: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={editForm.description || ''} onChange={e => setEditForm({ ...editForm, description: e.target.value })} /></div>
              <div className="form-group"><label className="form-label required">Module</label><select className="form-select" value={editForm.module_id || ''} onChange={e => setEditForm({ ...editForm, module_id: e.target.value })}>{modules.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Assignee</label><select className="form-select" value={editForm.assignee_id || ''} onChange={e => setEditForm({ ...editForm, assignee_id: e.target.value || null })}><option value="">Unassigned</option>{members.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}</select></div>
              <div className="form-group"><label className="form-label required">Status</label><select className="form-select" value={editForm.status || ''} onChange={e => setEditForm({ ...editForm, status: e.target.value as TaskStatus })}>{TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select></div>
              <div className="form-group"><label className="form-label required">Priority</label><select className="form-select" value={editForm.priority || ''} onChange={e => setEditForm({ ...editForm, priority: e.target.value as Priority })}>{PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Estimated Hours</label><input type="number" className="form-input" value={editForm.estimated_hours || ''} onChange={e => setEditForm({ ...editForm, estimated_hours: e.target.value ? Number(e.target.value) : undefined })} /></div>
              <div className="form-group"><label className="form-label">Actual Hours</label><input type="number" className="form-input" value={editForm.actual_hours || ''} onChange={e => setEditForm({ ...editForm, actual_hours: e.target.value ? Number(e.target.value) : undefined })} /></div>
              <div className="form-group"><label className="form-label">Due Date</label><input type="date" className="form-input" value={editForm.due_date || ''} onChange={e => setEditForm({ ...editForm, due_date: e.target.value })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setEditItem(null)}>Cancel</button><button className="btn btn-primary" onClick={handleEdit}>Save</button></div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}