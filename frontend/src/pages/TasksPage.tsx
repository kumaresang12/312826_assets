import { useState, useEffect } from 'react';
import { list_tasks, list_applications, create_task, update_task, delete_task } from '../api-client';
import type { TaskResponse, TaskCreate, TaskUpdate, TaskListParams, ApplicationResponse, TaskStatus, TaskPriority } from '../types';
import { TASK_STATUS_OPTIONS, TASK_PRIORITY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function TasksPage() {
  const [tasks, setTasks] = useState<TaskResponse[]>([]);
  const [applications, setApplications] = useState<ApplicationResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [filters, setFilters] = useState<TaskListParams>({ page: 1, page_size: 20 });
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskResponse | null>(null);
  const [form, setForm] = useState<TaskCreate>({ title: '', application_id: '', priority: 'medium', status: 'pending' });
  const [submitting, setSubmitting] = useState(false);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [assigneeDebounce, setAssigneeDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (params: TaskListParams) => {
    setLoading(true);
    try {
      const [taskRes, appRes] = await Promise.all([list_tasks(params), list_applications({ page_size: 100 })]);
      setTasks(taskRes.items);
      setTotal(taskRes.total);
      setApplications(appRes.items);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const handleSearch = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    setSearchDebounce(setTimeout(() => setFilters((f) => ({ ...f, search: value, page: 1 })), 300));
  };
  const handleAssignee = (value: string) => {
    if (assigneeDebounce) clearTimeout(assigneeDebounce);
    setAssigneeDebounce(setTimeout(() => setFilters((f) => ({ ...f, assignee: value, page: 1 })), 300));
  };
  const openCreate = () => {
    setEditingTask(null);
    setForm({ title: '', application_id: applications[0]?.id || '', priority: 'medium', status: 'pending' });
    setModalOpen(true);
  };
  const openEdit = (task: TaskResponse) => {
    setEditingTask(task);
    setForm({ title: task.title, application_id: task.application_id, priority: task.priority, status: task.status, assignee: task.assignee || '', due_date: task.due_date || '', description: task.description || '', notes: task.notes || '' });
    setModalOpen(true);
  };
  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      if (editingTask) {
        const updateData: TaskUpdate = { ...form };
        await update_task(editingTask.id, updateData);
        showToast('Task updated', 'success');
      } else {
        await create_task(form);
        showToast('Task created', 'success');
      }
      setModalOpen(false);
      loadData(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this task?')) return;
    try {
      await delete_task(id);
      showToast('Task deleted', 'success');
      loadData(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const getStatusPill = (status: TaskStatus) => {
    const colors: Record<TaskStatus, string> = { pending: 'pill-gray', in_progress: 'pill-blue', completed: 'pill-green', blocked: 'pill-orange', failed: 'pill-red' };
    return <span className={`pill ${colors[status]}`}>{status.replace('_', ' ')}</span>;
  };
  const getPriorityPill = (priority: TaskPriority) => {
    const colors: Record<TaskPriority, string> = { low: 'pill-gray', medium: 'pill-blue', high: 'pill-orange', critical: 'pill-red' };
    return <span className={`pill ${colors[priority]}`}>{priority}</span>;
  };
  const columns: Column<TaskResponse>[] = [
    { key: 'title', header: 'Title' },
    { key: 'application_name', header: 'Application' },
    { key: 'priority', header: 'Priority', render: (v) => getPriorityPill(v as TaskPriority) },
    { key: 'status', header: 'Status', render: (v) => getStatusPill(v as TaskStatus) },
    { key: 'assignee', header: 'Assignee', render: (v) => v || '-' },
    { key: 'due_date', header: 'Due Date', render: (v, row) => (<>{v || '-'}{row.is_overdue && <span className="overdue-icon">⚠️</span>}</>) },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Tasks</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-icon" onClick={() => loadData(filters)} title="Refresh">🔄</button>
          <button className="btn btn-primary" onClick={openCreate}>+ Add Task</button>
        </div>
      </div>
      <div className="card">
        <div className="filters">
          <input className="filter-input" placeholder="Search..." onChange={(e) => handleSearch(e.target.value)} />
          <select className="filter-select" value={filters.application_id || ''} onChange={(e) => setFilters((f) => ({ ...f, application_id: e.target.value || undefined, page: 1 }))}>
            <option value="">All Applications</option>
            {applications.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </select>
          <select className="filter-select" value={filters.status || ''} onChange={(e) => setFilters((f) => ({ ...f, status: (e.target.value as TaskStatus) || undefined, page: 1 }))}>
            <option value="">All Statuses</option>
            {TASK_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
          <select className="filter-select" value={filters.priority || ''} onChange={(e) => setFilters((f) => ({ ...f, priority: (e.target.value as TaskPriority) || undefined, page: 1 }))}>
            <option value="">All Priorities</option>
            {TASK_PRIORITY_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
          <input className="filter-input" placeholder="Assignee..." onChange={(e) => handleAssignee(e.target.value)} />
        </div>
        {loading ? (
          <div className="loading"><div className="spinner"></div></div>
        ) : tasks.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">✅</div>
            <div className="empty-state-title">No tasks found</div>
            <p>Get started by adding your first task.</p>
            <button className="btn btn-primary" style={{ marginTop: '1rem' }} onClick={openCreate}>+ Add Task</button>
          </div>
        ) : (
          <>
            <DataTable data={tasks} columns={columns} actions={(row) => (
              <>
                <button className="btn btn-icon" onClick={() => openEdit(row)} title="Edit">✏️</button>
                <button className="btn btn-icon" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
              </>
            )} />
            <div className="pagination">
              <span className="pagination-info">Showing {tasks.length} of {total}</span>
              <div className="pagination-btns">
                <button className="btn btn-secondary" disabled={filters.page === 1} onClick={() => setFilters((f) => ({ ...f, page: (f.page || 1) - 1 }))}>Previous</button>
                <button className="btn btn-secondary" disabled={tasks.length < (filters.page_size || 20)} onClick={() => setFilters((f) => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingTask ? 'Edit Task' : 'Create Task'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Title <span className="required">*</span></label>
                <input className="form-input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Application <span className="required">*</span></label>
                <select className="form-select" value={form.application_id} onChange={(e) => setForm({ ...form, application_id: e.target.value })}>
                  <option value="">Select application</option>
                  {applications.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Priority</label>
                <select className="form-select" value={form.priority || 'medium'} onChange={(e) => setForm({ ...form, priority: e.target.value as TaskPriority })}>
                  {TASK_PRIORITY_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={form.status || 'pending'} onChange={(e) => setForm({ ...form, status: e.target.value as TaskStatus })}>
                  {TASK_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Assignee</label>
                <input className="form-input" value={form.assignee || ''} onChange={(e) => setForm({ ...form, assignee: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Due Date</label>
                <input className="form-input" type="date" value={form.due_date || ''} onChange={(e) => setForm({ ...form, due_date: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })}></textarea>
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={form.notes || ''} onChange={(e) => setForm({ ...form, notes: e.target.value })}></textarea>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={submitting || !form.title || !form.application_id}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}