import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_tasks, create_task, update_task, delete_task, list_modules, list_team_members } from '../api-client';
import type { TaskResponse, TaskCreate, TaskUpdate, TaskListParams, ModuleResponse, TeamMemberResponse } from '../types';
import { TASK_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
const statusColors: Record<string, string> = { todo: 'pill-gray', in_progress: 'pill-blue', review: 'pill-yellow', done: 'pill-green', blocked: 'pill-red' };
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
  const [filters, setFilters] = useState<TaskListParams>({ search: '', status: searchParams.get('status') as TaskListParams['status'] || undefined, module_id: undefined, assignee_id: undefined, page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<TaskResponse | null>(null);
  const [form, setForm] = useState<TaskCreate>({ title: '', module_id: '' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: string } | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (p: TaskListParams) => {
    setLoading(true);
    try {
      const [taskRes, modRes, memRes] = await Promise.all([list_tasks(p), list_modules({ page_size: 100 }), list_team_members({ page_size: 100 })]);
      setTasks(taskRes.items);
      setTotal(taskRes.total);
      setPage(taskRes.page);
      setTotalPages(taskRes.total_pages);
      setModules(modRes.items);
      setMembers(memRes.items);
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  const showToast = (msg: string, type = 'success') => { setToast({ msg, type }); setTimeout(() => setToast(null), 3000); };
  const handleSearch = (val: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => setFilters(f => ({ ...f, search: val, page: 1 })), 300));
  };
  const openCreate = () => { setEditItem(null); setForm({ title: '', module_id: modules[0]?.id || '' }); setShowModal(true); };
  const openEdit = (item: TaskResponse) => { setEditItem(item); setForm({ title: item.title, description: item.description, module_id: item.module_id, assignee_id: item.assignee_id, status: item.status, estimated_hours: item.estimated_hours, actual_hours: item.actual_hours, due_date: item.due_date }); setShowModal(true); };
  const handleSubmit = async () => {
    setSaving(true);
    try {
      if (editItem) {
        const updated = await update_task(editItem.id, form as TaskUpdate);
        setTasks(t => t.map(x => x.id === updated.id ? updated : x));
        showToast('Task updated');
      } else {
        await create_task(form);
        loadData(filters);
        showToast('Task created');
      }
      setShowModal(false);
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSaving(false); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this task?')) return;
    try { await delete_task(id); setTasks(t => t.filter(x => x.id !== id)); showToast('Task deleted'); }
    catch (e) { showToast((e as Error).message, 'error'); }
  };
  const handleStatusChange = async (item: TaskResponse, newStatus: string) => {
    try {
      const updated = await update_task(item.id, { status: newStatus as TaskUpdate['status'] });
      setTasks(t => t.map(x => x.id === updated.id ? updated : x));
    } catch (e) { showToast((e as Error).message, 'error'); }
  };
  const columns: Column<TaskResponse>[] = [
    { key: 'task_number', header: 'Number' },
    { key: 'title', header: 'Title' },
    { key: 'module_name', header: 'Module', render: (v) => v || '-' },
    { key: 'assignee_name', header: 'Assignee', render: (v) => v || '-' },
    { key: 'status', header: 'Status', render: (_, row) => (
      <select className="status-select" value={row.status} onClick={e => e.stopPropagation()} onChange={e => handleStatusChange(row, e.target.value)}>
        {TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
      </select>
    )},
    { key: 'estimated_hours', header: 'Est. Hours', render: (v) => v !== undefined && v !== null ? `${v}h` : '-' },
    { key: 'due_date', header: 'Due Date', render: (v, row) => <span className={row.is_overdue ? 'overdue' : ''}>{v ? new Date(String(v)).toLocaleDateString() : '-'}</span> },
    { key: 'is_overdue', header: 'Overdue', render: (v) => v ? <span className="pill pill-red">Overdue</span> : <span className="pill pill-gray">On Track</span> },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions" onClick={e => e.stopPropagation()}>
        <button className="icon-btn" onClick={() => openEdit(row)}>✏️</button>
        <button className="icon-btn danger" onClick={() => handleDelete(row.id)}>🗑️</button>
      </div>
    )},
  ];
  return (
    <div>
      <div className="page-header">
        <h2 className="page-title">Tasks ({total})</h2>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Task</button>
      </div>
      <div className="filters">
        <input className="filter-input" placeholder="Search tasks..." onChange={e => handleSearch(e.target.value)} />
        <select className="filter-select" value={filters.module_id || ''} onChange={e => setFilters(f => ({ ...f, module_id: e.target.value || undefined, page: 1 }))}>
          <option value="">All Modules</option>
          {modules.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
        </select>
        <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as TaskListParams['status'] || undefined, page: 1 }))}>
          <option value="">All Statuses</option>
          {TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-select" value={filters.assignee_id || ''} onChange={e => setFilters(f => ({ ...f, assignee_id: e.target.value || undefined, page: 1 }))}>
          <option value="">All Assignees</option>
          {members.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
        </select>
      </div>
      <div className="card">
        <DataTable data={tasks} columns={columns} loading={loading} onRowClick={row => navigate(`/tasks/${row.id}`)} emptyMessage="No tasks found. Click 'Add Task' to create one." />
        {totalPages > 1 && (
          <div className="pagination">
            <span className="pagination-info">Page {page} of {totalPages}</span>
            <div className="pagination-btns">
              <button className="btn btn-secondary btn-sm" disabled={page <= 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
              <button className="btn btn-secondary btn-sm" disabled={page >= totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
            </div>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editItem ? 'Edit Task' : 'Create Task'}</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Title</label><input className="form-input" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label required">Module</label><select className="form-select" value={form.module_id} onChange={e => setForm(f => ({ ...f, module_id: e.target.value }))}><option value="">Select Module</option>{modules.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Assignee</label><select className="form-select" value={form.assignee_id || ''} onChange={e => setForm(f => ({ ...f, assignee_id: e.target.value || undefined }))}><option value="">Unassigned</option>{members.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Status</label><select className="form-select" value={form.status || 'todo'} onChange={e => setForm(f => ({ ...f, status: e.target.value as TaskCreate['status'] }))}>{TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Estimated Hours</label><input type="number" className="form-input" min="0" step="0.5" value={form.estimated_hours ?? ''} onChange={e => setForm(f => ({ ...f, estimated_hours: e.target.value ? Number(e.target.value) : undefined }))} /></div>
              <div className="form-group"><label className="form-label">Actual Hours</label><input type="number" className="form-input" min="0" step="0.5" value={form.actual_hours ?? ''} onChange={e => setForm(f => ({ ...f, actual_hours: e.target.value ? Number(e.target.value) : undefined }))} /></div>
              <div className="form-group"><label className="form-label">Due Date</label><input type="date" className="form-input" value={form.due_date || ''} onChange={e => setForm(f => ({ ...f, due_date: e.target.value || undefined }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button><button className="btn btn-primary" disabled={saving || !form.title || !form.module_id} onClick={handleSubmit}>{saving ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}