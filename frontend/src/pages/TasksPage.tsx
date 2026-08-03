import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_tasks, list_phases, create_task, update_task, delete_task } from '../api-client';
import type { TaskResponse, TaskCreate, TaskUpdate, TaskStatus, TaskPriority, PhaseResponse, TaskListParams } from '../types';
import { TASK_STATUS_OPTIONS, TASK_PRIORITY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
const statusColors: Record<TaskStatus, string> = { todo: 'pill-gray', in_progress: 'pill-blue', review: 'pill-yellow', completed: 'pill-green', blocked: 'pill-red' };
const priorityColors: Record<TaskPriority, string> = { low: 'pill-gray', medium: 'pill-blue', high: 'pill-orange', critical: 'pill-red' };
export default function TasksPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [tasks, setTasks] = useState<TaskResponse[]>([]);
  const [phases, setPhases] = useState<PhaseResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(20);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<TaskListParams>({ phase_id: searchParams.get('phase_id') || '', status: searchParams.get('status') || '', priority: searchParams.get('priority') || '', assignee: '', search: '' });
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskResponse | null>(null);
  const [form, setForm] = useState<TaskCreate>({ title: '', phase_id: '', status: 'todo', priority: 'medium' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [statusDropdown, setStatusDropdown] = useState<string | null>(null);
  const [priorityDropdown, setPriorityDropdown] = useState<string | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (p: number = page) => {
    try {
      setLoading(true);
      const params: TaskListParams = { ...filters, page: p, page_size: pageSize };
      const data = await list_tasks(params);
      setTasks(data.items);
      setTotal(data.total);
      setTotalPages(data.total_pages);
      setPage(data.page);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  const loadPhases = async () => {
    try { const data = await list_phases(); setPhases(data); }
    catch (e) { console.error(e); }
  };
  useEffect(() => { loadPhases(); }, []);
  useEffect(() => { loadData(1); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleFilterChange = (key: keyof TaskListParams, value: string) => {
    if (key === 'assignee' || key === 'search') {
      if (debounceTimer) clearTimeout(debounceTimer);
      setDebounceTimer(setTimeout(() => setFilters(prev => ({ ...prev, [key]: value })), 300));
    } else {
      setFilters(prev => ({ ...prev, [key]: value }));
      setSearchParams(sp => { if (value) sp.set(key, value); else sp.delete(key); return sp; });
    }
  };
  const openCreate = () => { setEditingTask(null); setForm({ title: '', phase_id: phases[0]?.id || '', status: 'todo', priority: 'medium' }); setModalOpen(true); };
  const openEdit = (t: TaskResponse) => { setEditingTask(t); setForm({ title: t.title, description: t.description || undefined, phase_id: t.phase_id, status: t.status, priority: t.priority, assignee: t.assignee || undefined, due_date: t.due_date || undefined, estimated_hours: t.estimated_hours || undefined, actual_hours: t.actual_hours || undefined, tags: t.tags || undefined }); setModalOpen(true); };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingTask) {
        const updated = await update_task(editingTask.id, form as TaskUpdate);
        setTasks(prev => prev.map(t => t.id === updated.id ? updated : t));
        setToast('Task updated');
      } else {
        await create_task(form);
        loadData(1);
        setToast('Task created');
      }
      setModalOpen(false);
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this item?')) return;
    try {
      await delete_task(id);
      setTasks(prev => prev.filter(t => t.id !== id));
      setToast('Task deleted');
    } catch (e) { setToast((e as Error).message); }
  };
  const handleStatusChange = async (t: TaskResponse, newStatus: TaskStatus) => {
    try {
      const updated = await update_task(t.id, { status: newStatus });
      setTasks(prev => prev.map(x => x.id === updated.id ? updated : x));
      setStatusDropdown(null);
    } catch (e) { setToast((e as Error).message); }
  };
  const handlePriorityChange = async (t: TaskResponse, newPriority: TaskPriority) => {
    try {
      const updated = await update_task(t.id, { priority: newPriority });
      setTasks(prev => prev.map(x => x.id === updated.id ? updated : x));
      setPriorityDropdown(null);
    } catch (e) { setToast((e as Error).message); }
  };
  const columns: Column<TaskResponse>[] = [
    { key: 'task_number', header: '#' },
    { key: 'title', header: 'Title', render: (_, row) => (<span>{row.title}{row.is_overdue && <span className="badge-overdue">Overdue</span>}</span>) },
    { key: 'phase_name', header: 'Phase' },
    { key: 'status', header: 'Status', render: (_, row) => (
      <div style={{ position: 'relative' }}>
        <span className={`pill ${statusColors[row.status]}`} onClick={() => setStatusDropdown(statusDropdown === row.id ? null : row.id)}>{row.status.replace('_', ' ')}</span>
        {statusDropdown === row.id && (
          <div className="pill-dropdown">{TASK_STATUS_OPTIONS.map(s => <div key={s} className="pill-option" onClick={() => handleStatusChange(row, s)}>{s.replace('_', ' ')}</div>)}</div>
        )}
      </div>
    )},
    { key: 'priority', header: 'Priority', render: (_, row) => (
      <div style={{ position: 'relative' }}>
        <span className={`pill ${priorityColors[row.priority]}`} onClick={() => setPriorityDropdown(priorityDropdown === row.id ? null : row.id)}>{row.priority}</span>
        {priorityDropdown === row.id && (
          <div className="pill-dropdown">{TASK_PRIORITY_OPTIONS.map(p => <div key={p} className="pill-option" onClick={() => handlePriorityChange(row, p)}>{p}</div>)}</div>
        )}
      </div>
    )},
    { key: 'assignee', header: 'Assignee', render: v => v || '-' },
    { key: 'due_date', header: 'Due Date', render: v => v ? new Date(v as string).toLocaleDateString() : '-' },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Tasks</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Task</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Phase</label>
          <select className="filter-select" value={filters.phase_id || ''} onChange={e => handleFilterChange('phase_id', e.target.value)}>
            <option value="">All Phases</option>
            {phases.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" value={filters.status || ''} onChange={e => handleFilterChange('status', e.target.value)}>
            <option value="">All</option>
            {TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Priority</label>
          <select className="filter-select" value={filters.priority || ''} onChange={e => handleFilterChange('priority', e.target.value)}>
            <option value="">All</option>
            {TASK_PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Assignee</label>
          <input type="text" className="filter-input" placeholder="Filter by assignee..." onChange={e => handleFilterChange('assignee', e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input type="text" className="filter-input" placeholder="Search tasks..." onChange={e => handleFilterChange('search', e.target.value)} />
        </div>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : error ? <div className="empty-state">{error}</div> : (
          <DataTable data={tasks} columns={columns} keyField="id" actions={row => (
            <>
              <button className="btn btn-icon" onClick={() => openEdit(row)} title="Edit">✏️</button>
              <button className="btn btn-icon" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
            </>
          )} />
        )}
        {totalPages > 1 && (
          <div className="pagination">
            <button className="pagination-btn" onClick={() => loadData(page - 1)} disabled={page <= 1}>← Prev</button>
            <span className="pagination-info">Page {page} of {totalPages} ({total} items)</span>
            <button className="pagination-btn" onClick={() => loadData(page + 1)} disabled={page >= totalPages}>Next →</button>
          </div>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">{editingTask ? 'Edit Task' : 'Create Task'}</span>
              <button className="modal-close" onClick={() => setModalOpen(false)}>×</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Title <span className="required">*</span></label>
                  <input type="text" className="form-input" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} required maxLength={200} />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} maxLength={2000} />
                </div>
                <div className="form-group">
                  <label className="form-label">Phase <span className="required">*</span></label>
                  <select className="form-select" value={form.phase_id} onChange={e => setForm({ ...form, phase_id: e.target.value })} required>
                    <option value="">Select phase...</option>
                    {phases.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select className="form-select" value={form.status} onChange={e => setForm({ ...form, status: e.target.value as TaskStatus })}>
                      {TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Priority</label>
                    <select className="form-select" value={form.priority} onChange={e => setForm({ ...form, priority: e.target.value as TaskPriority })}>
                      {TASK_PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                    </select>
                  </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label">Assignee</label>
                    <input type="text" className="form-input" value={form.assignee || ''} onChange={e => setForm({ ...form, assignee: e.target.value })} maxLength={100} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Due Date</label>
                    <input type="date" className="form-input" value={form.due_date || ''} onChange={e => setForm({ ...form, due_date: e.target.value })} />
                  </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label">Estimated Hours</label>
                    <input type="number" className="form-input" value={form.estimated_hours || ''} onChange={e => setForm({ ...form, estimated_hours: e.target.value ? Number(e.target.value) : undefined })} min={0} step="0.5" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Actual Hours</label>
                    <input type="number" className="form-input" value={form.actual_hours || ''} onChange={e => setForm({ ...form, actual_hours: e.target.value ? Number(e.target.value) : undefined })} min={0} step="0.5" />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Tags</label>
                  <input type="text" className="form-input" value={form.tags || ''} onChange={e => setForm({ ...form, tags: e.target.value })} placeholder="Comma separated tags" maxLength={500} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : editingTask ? 'Update' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}