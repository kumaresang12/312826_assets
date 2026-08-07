import { useState, useEffect } from 'react';
import { list_tasks, list_onboardings, create_task, update_task, delete_task, complete_task } from '../api-client';
import type { TaskResponse, TaskCreate, TaskUpdate, TaskListParams, OnboardingResponse } from '../types';
import { TASK_STATUS_OPTIONS, OWNER_TYPE_OPTIONS, PRIORITY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
const statusPill = (status: string) => {
  const colors: Record<string, string> = { pending: 'pill-gray', in_progress: 'pill-blue', completed: 'pill-green', blocked: 'pill-red', skipped: 'pill-yellow' };
  return <span className={`pill ${colors[status] || 'pill-gray'}`}>{status.replace('_', ' ')}</span>;
};
const priorityPill = (p: string) => {
  const colors: Record<string, string> = { low: 'pill-gray', medium: 'pill-blue', high: 'pill-orange', critical: 'pill-red' };
  return <span className={`pill ${colors[p] || 'pill-gray'}`}>{p}</span>;
};
export default function TasksPage() {
  const [items, setItems] = useState<TaskResponse[]>([]);
  const [onboardings, setOnboardings] = useState<OnboardingResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<TaskListParams>({ status: '', owner_type: '', priority: '', search: '', page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<TaskResponse | null>(null);
  const [form, setForm] = useState<TaskCreate>({ onboarding_id: '', title: '', owner_type: 'HR', due_date: '' });
  const [saving, setSaving] = useState(false);
  const [completing, setCompleting] = useState<string | null>(null);
  const [toast, setToast] = useState<{ msg: string; type: string } | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const showToast = (msg: string, type = 'success') => { setToast({ msg, type }); setTimeout(() => setToast(null), 3000); };
  const loadData = async (params: TaskListParams) => {
    setLoading(true);
    try {
      const [res, obRes] = await Promise.all([list_tasks(params), list_onboardings({ page_size: 100 })]);
      setItems(res.items);
      setTotal(res.total);
      setOnboardings(obRes.items);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  const handleSearch = (val: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => setFilters(f => ({ ...f, search: val, page: 1 })), 300));
  };
  const openCreate = () => {
    setEditItem(null);
    setForm({ onboarding_id: '', title: '', owner_type: 'HR', due_date: '', priority: 'medium' });
    setShowModal(true);
  };
  const openEdit = (item: TaskResponse) => {
    setEditItem(item);
    setForm({
      onboarding_id: item.onboarding_id, title: item.title, description: item.description,
      owner_type: item.owner_type, assignee_name: item.assignee_name, assignee_email: item.assignee_email,
      priority: item.priority, due_date: item.due_date, is_blocking: item.is_blocking
    });
    setShowModal(true);
  };
  const handleSubmit = async () => {
    setSaving(true);
    try {
      if (editItem) {
        const updated = await update_task(editItem.id, form as TaskUpdate);
        setItems(items.map(i => i.id === updated.id ? updated : i));
        showToast('Task updated');
      } else {
        const created = await create_task(form);
        setItems([created, ...items]);
        showToast('Task created');
      }
      setShowModal(false);
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSaving(false); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this task?')) return;
    try {
      await delete_task(id);
      setItems(items.filter(i => i.id !== id));
      showToast('Task deleted');
    } catch (e) { showToast((e as Error).message, 'error'); }
  };
  const handleComplete = async (id: string) => {
    setCompleting(id);
    try {
      const updated = await complete_task(id);
      setItems(items.map(i => i.id === updated.id ? updated : i));
      showToast('Task completed');
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setCompleting(null); }
  };
  const handleStatusChange = async (item: TaskResponse, newStatus: string) => {
    try {
      const updated = await update_task(item.id, { status: newStatus as TaskResponse['status'] });
      setItems(items.map(i => i.id === updated.id ? updated : i));
    } catch (e) { showToast((e as Error).message, 'error'); }
  };
  const columns: Column<TaskResponse>[] = [
    { key: 'title', header: 'Task' },
    { key: 'employee_name', header: 'Employee' },
    { key: 'owner_type', header: 'Owner' },
    { key: 'assignee_name', header: 'Assignee' },
    { key: 'priority', header: 'Priority', render: (v) => priorityPill(String(v)) },
    { key: 'status', header: 'Status', render: (_, row) => (
      <select className="filter-select" value={row.status} onChange={e => handleStatusChange(row, e.target.value)} onClick={e => e.stopPropagation()}>
        {TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
      </select>
    )},
    { key: 'due_date', header: 'Due Date' },
    { key: 'is_overdue', header: 'Overdue', render: (v) => v ? <span className="overdue">Yes</span> : 'No' }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Tasks</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ New Task</button>
      </div>
      <div className="filters-bar">
        <input type="text" className="filter-input" placeholder="Search..." onChange={e => handleSearch(e.target.value)} />
        <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value, page: 1 }))}>
          <option value="">All Status</option>
          {TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-select" value={filters.owner_type || ''} onChange={e => setFilters(f => ({ ...f, owner_type: e.target.value, page: 1 }))}>
          <option value="">All Owners</option>
          {OWNER_TYPE_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
        </select>
        <select className="filter-select" value={filters.priority || ''} onChange={e => setFilters(f => ({ ...f, priority: e.target.value, page: 1 }))}>
          <option value="">All Priority</option>
          {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
        </select>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : error ? <div className="empty-state"><p>{error}</p></div> : (
          <DataTable
            data={items}
            columns={columns}
            actions={(row) => (
              <div className="actions">
                {row.status !== 'completed' && (
                  <button className="btn btn-sm btn-secondary" onClick={() => handleComplete(row.id)} disabled={completing === row.id}>
                    {completing === row.id ? '...' : '✓'}
                  </button>
                )}
                <button className="action-btn" title="Edit" onClick={() => openEdit(row)}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                </button>
                <button className="action-btn danger" title="Delete" onClick={() => handleDelete(row.id)}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/></svg>
                </button>
              </div>
            )}
          />
        )}
        {!loading && total > (filters.page_size || 20) && (
          <div className="pagination">
            <button className="btn btn-secondary btn-sm" disabled={(filters.page || 1) <= 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Prev</button>
            <span>Page {filters.page || 1} of {Math.ceil(total / (filters.page_size || 20))}</span>
            <button className="btn btn-secondary btn-sm" disabled={(filters.page || 1) >= Math.ceil(total / (filters.page_size || 20))} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Task' : 'New Task'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              {!editItem && (
                <div className="form-group">
                  <label className="form-label required">Onboarding</label>
                  <select className="form-select" value={form.onboarding_id} onChange={e => setForm({ ...form, onboarding_id: e.target.value })}>
                    <option value="">Select...</option>
                    {onboardings.map(o => <option key={o.id} value={o.id}>{o.employee_name}</option>)}
                  </select>
                </div>
              )}
              <div className="form-group"><label className="form-label required">Title</label><input className="form-input" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} /></div>
              <div className="form-group"><label className="form-label required">Owner Type</label><select className="form-select" value={form.owner_type} onChange={e => setForm({ ...form, owner_type: e.target.value as TaskCreate['owner_type'] })}>{OWNER_TYPE_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Assignee Name</label><input className="form-input" value={form.assignee_name || ''} onChange={e => setForm({ ...form, assignee_name: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Assignee Email</label><input type="email" className="form-input" value={form.assignee_email || ''} onChange={e => setForm({ ...form, assignee_email: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Priority</label><select className="form-select" value={form.priority || 'medium'} onChange={e => setForm({ ...form, priority: e.target.value as TaskCreate['priority'] })}>{PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}</select></div>
              <div className="form-group"><label className="form-label required">Due Date</label><input type="date" className="form-input" value={form.due_date} onChange={e => setForm({ ...form, due_date: e.target.value })} /></div>
              <div className="form-group form-checkbox"><input type="checkbox" checked={form.is_blocking || false} onChange={e => setForm({ ...form, is_blocking: e.target.checked })} /><label>Is Blocking</label></div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}