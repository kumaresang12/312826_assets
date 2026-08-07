import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { list_tasks, create_task, update_task, delete_task, complete_task, list_leads, list_sales_reps } from '../api-client';
import type { Task, TaskCreate, TaskUpdate, TaskListParams, Lead, SalesRep, TaskType, TaskStatus, TaskPriority } from '../types';
import { TASK_TYPE_OPTIONS, TASK_STATUS_OPTIONS, TASK_PRIORITY_OPTIONS } from '../types';
export default function TasksPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [salesReps, setSalesReps] = useState<SalesRep[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<TaskListParams>({
    status: undefined, task_type: undefined, assigned_rep_id: undefined,
    lead_id: undefined, due_before: undefined, due_after: undefined,
    page: 1, page_size: 20
  });
  const [showModal, setShowModal] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [form, setForm] = useState<TaskCreate>({ lead_id: '', task_type: 'Phone Call', title: '', description: '', priority: 'Normal', due_at: '' });
  const [saving, setSaving] = useState(false);
  const [completing, setCompleting] = useState<string | null>(null);
  const loadData = async (params: TaskListParams) => {
    setLoading(true);
    setError(null);
    try {
      const res = await list_tasks(params);
      setTasks(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const loadLeadsAndReps = async () => {
    try {
      const [leadsRes, repsRes] = await Promise.all([
        list_leads({ page_size: 100 }),
        list_sales_reps({ is_active: true, page_size: 100 })
      ]);
      setLeads(leadsRes.items);
      setSalesReps(repsRes.items);
    } catch (e) { /* ignore */ }
  };
  useEffect(() => { loadLeadsAndReps(); }, []);
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleCreate = () => {
    setEditingTask(null);
    setForm({ lead_id: '', task_type: 'Phone Call', title: '', description: '', priority: 'Normal', due_at: new Date(Date.now() + 86400000).toISOString().slice(0, 16) });
    setShowModal(true);
  };
  const handleEdit = (task: Task) => {
    setEditingTask(task);
    setForm({
      lead_id: task.lead_id, task_type: task.task_type, title: task.title,
      description: task.description, priority: task.priority,
      due_at: new Date(task.due_at).toISOString().slice(0, 16),
      assigned_rep_id: task.assigned_rep_id
    });
    setShowModal(true);
  };
  const handleDelete = async (task: Task) => {
    if (!window.confirm(`Delete task "${task.title}"?`)) return;
    try {
      await delete_task(task.id);
      setTasks(t => t.filter(x => x.id !== task.id));
      setToast('Task deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleComplete = async (task: Task) => {
    setCompleting(task.id);
    try {
      const updated = await complete_task(task.id);
      setTasks(t => t.map(x => x.id === updated.id ? updated : x));
      setToast('Task completed');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setCompleting(null);
    }
  };
  const handleStatusChange = async (task: Task, newStatus: TaskStatus) => {
    try {
      const updated = await update_task(task.id, { status: newStatus });
      setTasks(t => t.map(x => x.id === updated.id ? updated : x));
      setToast('Status updated');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingTask) {
        const updateData: TaskUpdate = {
          task_type: form.task_type, title: form.title, description: form.description,
          priority: form.priority, due_at: new Date(form.due_at).toISOString(),
          assigned_rep_id: form.assigned_rep_id
        };
        const updated = await update_task(editingTask.id, updateData);
        setTasks(t => t.map(x => x.id === updated.id ? updated : x));
        setToast('Task updated');
      } else {
        const created = await create_task({ ...form, due_at: new Date(form.due_at).toISOString() });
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
  const getStatusClass = (status: string) => {
    const map: Record<string, string> = { 'Pending': 'pill-pending', 'In Progress': 'pill-inprogress', 'Completed': 'pill-completed', 'Overdue': 'pill-overdue', 'Escalated': 'pill-escalated' };
    return map[status] || 'pill-pending';
  };
  const getPriorityClass = (priority: string) => {
    const map: Record<string, string> = { 'Urgent': 'pill-urgent', 'High': 'pill-high', 'Normal': 'pill-normal', 'Low': 'pill-low' };
    return map[priority] || 'pill-normal';
  };
  const columns: Column<Task>[] = [
    { key: 'title', header: 'Title' },
    { key: 'lead_name', header: 'Lead' },
    { key: 'task_type', header: 'Type' },
    { key: 'status', header: 'Status', render: (v, row) => (
      <select className="filter-select" style={{ padding: '4px 8px', fontSize: 12 }} value={v as string} onClick={(e) => e.stopPropagation()} onChange={(e) => handleStatusChange(row, e.target.value as TaskStatus)}>
        {TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
      </select>
    )},
    { key: 'priority', header: 'Priority', render: (v) => <span className={`pill ${getPriorityClass(v as string)}`}>{v as string}</span> },
    { key: 'due_at', header: 'Due', render: (v) => new Date(v as string).toLocaleString() },
    { key: 'assigned_rep_name', header: 'Assigned Rep', render: (v) => (v as string) || '-' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        {row.status !== 'Completed' && (
          <button className="btn btn-sm btn-secondary" onClick={(e) => { e.stopPropagation(); handleComplete(row); }} disabled={completing === row.id}>
            {completing === row.id ? '...' : '✓'}
          </button>
        )}
        <button className="icon-btn" onClick={(e) => { e.stopPropagation(); handleEdit(row); }} title="Edit">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
        </button>
        <button className="icon-btn danger" onClick={(e) => { e.stopPropagation(); handleDelete(row); }} title="Delete">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
        </button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Tasks</h1>
        <button className="btn btn-primary" onClick={handleCreate}>+ New Task</button>
      </div>
      {error && <div className="error">{error}</div>}
      <div className="filters">
        <select className="filter-select" value={filters.status || ''} onChange={(e) => setFilters(f => ({ ...f, status: e.target.value as TaskStatus || undefined, page: 1 }))}>
          <option value="">All Statuses</option>
          {TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="filter-select" value={filters.task_type || ''} onChange={(e) => setFilters(f => ({ ...f, task_type: e.target.value as TaskType || undefined, page: 1 }))}>
          <option value="">All Types</option>
          {TASK_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
        <select className="filter-select" value={filters.assigned_rep_id || ''} onChange={(e) => setFilters(f => ({ ...f, assigned_rep_id: e.target.value || undefined, page: 1 }))}>
          <option value="">All Reps</option>
          {salesReps.map(r => <option key={r.id} value={r.id}>{r.first_name} {r.last_name}</option>)}
        </select>
        <select className="filter-select" value={filters.lead_id || ''} onChange={(e) => setFilters(f => ({ ...f, lead_id: e.target.value || undefined, page: 1 }))}>
          <option value="">All Leads</option>
          {leads.map(l => <option key={l.id} value={l.id}>{l.first_name} {l.last_name}</option>)}
        </select>
        <input type="date" className="filter-input" placeholder="Due after" value={filters.due_after?.slice(0, 10) || ''} onChange={(e) => setFilters(f => ({ ...f, due_after: e.target.value ? new Date(e.target.value).toISOString() : undefined, page: 1 }))} />
        <input type="date" className="filter-input" placeholder="Due before" value={filters.due_before?.slice(0, 10) || ''} onChange={(e) => setFilters(f => ({ ...f, due_before: e.target.value ? new Date(e.target.value).toISOString() : undefined, page: 1 }))} />
      </div>
      <div className="card">
        <DataTable data={tasks} columns={columns} loading={loading} emptyMessage="No tasks found. Create your first task!" />
        {totalPages > 1 && (
          <div className="pagination">
            <button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Previous</button>
            <span className="pagination-info">Page {filters.page} of {totalPages} ({total} total)</span>
            <button className="btn btn-secondary btn-sm" disabled={filters.page === totalPages} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingTask ? 'Edit Task' : 'New Task'}</h2>
              <button className="icon-btn" onClick={() => setShowModal(false)}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Lead</label>
                  <select className="form-select" required value={form.lead_id} onChange={(e) => setForm(f => ({ ...f, lead_id: e.target.value }))} disabled={!!editingTask}>
                    <option value="">Select a lead...</option>
                    {leads.map(l => <option key={l.id} value={l.id}>{l.first_name} {l.last_name} - {l.company}</option>)}
                  </select>
                </div>
                <div className="form-group"><label className="form-label required">Title</label><input type="text" className="form-input" required value={form.title} onChange={(e) => setForm(f => ({ ...f, title: e.target.value }))} /></div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div className="form-group">
                    <label className="form-label required">Task Type</label>
                    <select className="form-select" required value={form.task_type} onChange={(e) => setForm(f => ({ ...f, task_type: e.target.value as TaskType }))}>
                      {TASK_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Priority</label>
                    <select className="form-select" value={form.priority || 'Normal'} onChange={(e) => setForm(f => ({ ...f, priority: e.target.value as TaskPriority }))}>
                      {TASK_PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                    </select>
                  </div>
                </div>
                <div className="form-group"><label className="form-label required">Due Date/Time</label><input type="datetime-local" className="form-input" required value={form.due_at} onChange={(e) => setForm(f => ({ ...f, due_at: e.target.value }))} /></div>
                <div className="form-group">
                  <label className="form-label">Assigned Rep</label>
                  <select className="form-select" value={form.assigned_rep_id || ''} onChange={(e) => setForm(f => ({ ...f, assigned_rep_id: e.target.value || null }))}>
                    <option value="">Unassigned</option>
                    {salesReps.map(r => <option key={r.id} value={r.id}>{r.first_name} {r.last_name}</option>)}
                  </select>
                </div>
                <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm(f => ({ ...f, description: e.target.value || null }))} /></div>
              </div>
              <div className="modal-footer"><button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button><button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button></div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}