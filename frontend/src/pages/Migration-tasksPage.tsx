import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_migration_tasks, create_migration_task, update_migration_task, delete_migration_task } from '../api-client';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import type { MigrationTaskResponse, MigrationTaskCreate, MigrationTaskUpdate, MigrationTaskListParams, TaskStatus, TaskPhase, Priority } from '../types';
import { TASK_STATUS_OPTIONS, TASK_PHASE_OPTIONS, PRIORITY_OPTIONS } from '../types';
export default function MigrationTasksPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [tasks, setTasks] = useState<MigrationTaskResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const initialStatus = searchParams.get('status') as TaskStatus | null;
  const [filters, setFilters] = useState<MigrationTaskListParams>({
    search: '',
    status: initialStatus || undefined,
    phase: undefined,
    priority: undefined,
    page: 1,
    page_size: 20
  });
  const [showModal, setShowModal] = useState(false);
  const [editTask, setEditTask] = useState<MigrationTaskResponse | null>(null);
  const [form, setForm] = useState<MigrationTaskCreate>({ name: '', phase: 'security_hardening', priority: 'medium' });
  const [editForm, setEditForm] = useState<MigrationTaskUpdate>({});
  const [submitting, setSubmitting] = useState(false);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    loadTasks();
  }, [filters]);
  const loadTasks = async () => {
    setLoading(true);
    try {
      const res = await list_migration_tasks(filters);
      setTasks(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => setFilters(f => ({ ...f, search: value, page: 1 })), 300);
    setDebounce(t);
  };
  const handleCreate = async () => {
    setSubmitting(true);
    try {
      await create_migration_task(form);
      setShowModal(false);
      setForm({ name: '', phase: 'security_hardening', priority: 'medium' });
      setToast('Task created successfully');
      loadTasks();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleUpdate = async () => {
    if (!editTask) return;
    setSubmitting(true);
    try {
      await update_migration_task(editTask.id, editForm);
      setEditTask(null);
      setToast('Task updated successfully');
      loadTasks();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this task?')) return;
    try {
      await delete_migration_task(id);
      setToast('Task deleted successfully');
      loadTasks();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleStatusChange = async (task: MigrationTaskResponse, status: TaskStatus) => {
    try {
      await update_migration_task(task.id, { status });
      setToast('Status updated');
      loadTasks();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openEdit = (task: MigrationTaskResponse) => {
    setEditTask(task);
    setEditForm({
      name: task.name,
      description: task.description,
      phase: task.phase,
      status: task.status,
      priority: task.priority,
      assigned_to: task.assigned_to,
      due_date: task.due_date,
      estimated_hours: task.estimated_hours,
      actual_hours: task.actual_hours,
      completion_notes: task.completion_notes
    });
  };
  const getStatusPill = (status: TaskStatus) => {
    const colors: Record<TaskStatus, string> = { pending: 'pill-gray', in_progress: 'pill-blue', completed: 'pill-green', failed: 'pill-red', blocked: 'pill-orange' };
    return <span className={`pill ${colors[status]}`}>{status.replace('_', ' ')}</span>;
  };
  const getPhasePill = (phase: TaskPhase) => {
    const colors: Record<TaskPhase, string> = { security_hardening: 'pill-purple', operational_readiness: 'pill-blue', dependency_decoupling: 'pill-teal', production_cutover: 'pill-green' };
    return <span className={`pill ${colors[phase]}`}>{phase.replace(/_/g, ' ')}</span>;
  };
  const getPriorityPill = (priority: Priority) => {
    const colors: Record<Priority, string> = { critical: 'pill-red', high: 'pill-orange', medium: 'pill-yellow', low: 'pill-gray' };
    return <span className={`pill ${colors[priority]}`}>{priority}</span>;
  };
  const columns: Column<MigrationTaskResponse>[] = [
    { key: 'task_number', header: 'Task #', render: (_, row) => <span className="link" onClick={e => { e.stopPropagation(); navigate(`/migration-tasks/${row.id}`); }}>{row.task_number}</span> },
    { key: 'name', header: 'Name' },
    { key: 'phase', header: 'Phase', render: (_, row) => getPhasePill(row.phase) },
    { key: 'status', header: 'Status', render: (_, row) => (
      <div className="inline-dropdown" onClick={e => e.stopPropagation()}>
        <select value={row.status} onChange={e => handleStatusChange(row, e.target.value as TaskStatus)}>
          {TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
      </div>
    )},
    { key: 'priority', header: 'Priority', render: (_, row) => getPriorityPill(row.priority) },
    { key: 'assigned_to', header: 'Assigned To', render: (_, row) => row.assigned_to || '-' },
    { key: 'due_date', header: 'Due Date', render: (_, row) => (
      <span>
        {row.due_date || '-'}
        {row.is_overdue && <span className="badge-overdue">OVERDUE</span>}
      </span>
    )},
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell" onClick={e => e.stopPropagation()}>
        <button className="icon-btn" onClick={() => openEdit(row)} title="Edit">✏️</button>
        <button className="icon-btn danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
      </div>
    )}
  ];
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Tasks</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Add Task</button>
      </div>
      {error && <div className="error-message">{error}</div>}
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input type="text" placeholder="Search tasks..." onChange={e => handleSearch(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as TaskStatus || undefined, page: 1 }))}>
            <option value="">All</option>
            {TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Phase</label>
          <select value={filters.phase || ''} onChange={e => setFilters(f => ({ ...f, phase: e.target.value as TaskPhase || undefined, page: 1 }))}>
            <option value="">All</option>
            {TASK_PHASE_OPTIONS.map(p => <option key={p} value={p}>{p.replace(/_/g, ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Priority</label>
          <select value={filters.priority || ''} onChange={e => setFilters(f => ({ ...f, priority: e.target.value as Priority || undefined, page: 1 }))}>
            <option value="">All</option>
            {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        <DataTable<MigrationTaskResponse> data={tasks} columns={columns} loading={loading} emptyMessage="No tasks found. Try adjusting filters or create a new task." />
        {totalPages > 1 && (
          <div className="pagination">
            <div className="pagination-info">Showing {tasks.length} of {total} tasks</div>
            <div className="pagination-controls">
              <button className="btn btn-sm btn-secondary" disabled={page === 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
              <span style={{ padding: '0 0.5rem' }}>Page {page} of {totalPages}</span>
              <button className="btn btn-sm btn-secondary" disabled={page === totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
            </div>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create Task</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-input" rows={3} value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Phase</label>
                <select className="form-input" value={form.phase} onChange={e => setForm(f => ({ ...f, phase: e.target.value as TaskPhase }))}>
                  {TASK_PHASE_OPTIONS.map(p => <option key={p} value={p}>{p.replace(/_/g, ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Priority</label>
                <select className="form-input" value={form.priority} onChange={e => setForm(f => ({ ...f, priority: e.target.value as Priority }))}>
                  {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Assigned To</label>
                <input className="form-input" value={form.assigned_to || ''} onChange={e => setForm(f => ({ ...f, assigned_to: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Due Date</label>
                <input type="date" className="form-input" value={form.due_date || ''} onChange={e => setForm(f => ({ ...f, due_date: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Estimated Hours</label>
                <input type="number" className="form-input" min="0" step="0.5" value={form.estimated_hours ?? ''} onChange={e => setForm(f => ({ ...f, estimated_hours: e.target.value ? Number(e.target.value) : undefined }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={submitting || !form.name}>{submitting ? 'Creating...' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {editTask && (
        <div className="modal-overlay" onClick={() => setEditTask(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Task</h2>
              <button className="modal-close" onClick={() => setEditTask(null)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={editForm.name || ''} onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-input" rows={3} value={editForm.description || ''} onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Phase</label>
                <select className="form-input" value={editForm.phase || ''} onChange={e => setEditForm(f => ({ ...f, phase: e.target.value as TaskPhase }))}>
                  {TASK_PHASE_OPTIONS.map(p => <option key={p} value={p}>{p.replace(/_/g, ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Status</label>
                <select className="form-input" value={editForm.status || ''} onChange={e => setEditForm(f => ({ ...f, status: e.target.value as TaskStatus }))}>
                  {TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Priority</label>
                <select className="form-input" value={editForm.priority || ''} onChange={e => setEditForm(f => ({ ...f, priority: e.target.value as Priority }))}>
                  {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Assigned To</label>
                <input className="form-input" value={editForm.assigned_to || ''} onChange={e => setEditForm(f => ({ ...f, assigned_to: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Due Date</label>
                <input type="date" className="form-input" value={editForm.due_date || ''} onChange={e => setEditForm(f => ({ ...f, due_date: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Estimated Hours</label>
                <input type="number" className="form-input" min="0" step="0.5" value={editForm.estimated_hours ?? ''} onChange={e => setEditForm(f => ({ ...f, estimated_hours: e.target.value ? Number(e.target.value) : undefined }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Actual Hours</label>
                <input type="number" className="form-input" min="0" step="0.5" value={editForm.actual_hours ?? ''} onChange={e => setEditForm(f => ({ ...f, actual_hours: e.target.value ? Number(e.target.value) : undefined }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Completion Notes</label>
                <textarea className="form-input" rows={3} value={editForm.completion_notes || ''} onChange={e => setEditForm(f => ({ ...f, completion_notes: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditTask(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}