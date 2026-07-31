import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_tasks, create_task, update_task, delete_task, list_applications } from '../api-client';
import type { TaskResponse, TaskCreate, TaskUpdate, TaskListParams, TaskStatus, TaskPriority, ApplicationResponse } from '../types';
import { TASK_STATUS_OPTIONS, TASK_PRIORITY_OPTIONS } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
export default function TasksPage() {
  const navigate = useNavigate();
  const [tasks, setTasks] = useState<TaskResponse[]>([]);
  const [applications, setApplications] = useState<ApplicationResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<TaskListParams>({
    search: '',
    application_id: undefined,
    status: undefined,
    priority: undefined,
    assignee: '',
    page: 1,
    page_size: 20,
  });
  const [showModal, setShowModal] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskResponse | null>(null);
  const [formData, setFormData] = useState<TaskCreate>({ application_id: '', title: '' });
  const [editData, setEditData] = useState<TaskUpdate>({});
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadApps = async () => {
    try {
      const res = await list_applications({ page_size: 100 });
      setApplications(res.items);
    } catch (e) {
      console.error(e);
    }
  };
  const loadData = async (params: TaskListParams) => {
    setLoading(true);
    try {
      const res = await list_tasks(params);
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
  useEffect(() => {
    loadApps();
  }, []);
  useEffect(() => {
    loadData(filters);
  }, [filters]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleSearchChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => {
      setFilters((f) => ({ ...f, search: value, page: 1 }));
    }, 300);
    setDebounce(t);
  };
  const handleAssigneeChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => {
      setFilters((f) => ({ ...f, assignee: value, page: 1 }));
    }, 300);
    setDebounce(t);
  };
  const handleCreate = async () => {
    try {
      await create_task(formData);
      setShowModal(false);
      setFormData({ application_id: '', title: '' });
      setToast('Task created successfully');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleUpdate = async () => {
    if (!editingTask) return;
    try {
      await update_task(editingTask.id, editData);
      setEditingTask(null);
      setToast('Task updated successfully');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async (task: TaskResponse) => {
    if (!window.confirm('Delete this task?')) return;
    try {
      await delete_task(task.id);
      setToast('Task deleted');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openEdit = (task: TaskResponse) => {
    setEditingTask(task);
    setEditData({
      title: task.title,
      description: task.description || '',
      status: task.status,
      priority: task.priority,
      assignee: task.assignee || '',
      due_date: task.due_date || '',
      notes: task.notes || '',
    });
  };
  const getStatusPill = (status: TaskStatus) => {
    const colors: Record<TaskStatus, string> = {
      pending: 'pill-gray',
      in_progress: 'pill-blue',
      blocked: 'pill-red',
      completed: 'pill-green',
      cancelled: 'pill-outline',
    };
    return <span className={`pill ${colors[status]}`}>{status.replace('_', ' ')}</span>;
  };
  const getPriorityPill = (priority: TaskPriority) => {
    const colors: Record<TaskPriority, string> = {
      low: 'pill-gray',
      medium: 'pill-blue',
      high: 'pill-orange',
      critical: 'pill-red',
    };
    return <span className={`pill ${colors[priority]}`}>{priority}</span>;
  };
  const columns: Column<TaskResponse>[] = [
    { key: 'task_number', header: 'Task #' },
    { key: 'title', header: 'Title' },
    { key: 'application_name', header: 'Application' },
    { key: 'status', header: 'Status', render: (v) => getStatusPill(v as TaskStatus) },
    { key: 'priority', header: 'Priority', render: (v) => getPriorityPill(v as TaskPriority) },
    { key: 'assignee', header: 'Assignee', render: (v) => v || '-' },
    {
      key: 'due_date',
      header: 'Due Date',
      render: (v, row) => (
        <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          {v ? new Date(v as string).toLocaleDateString() : '-'}
          {row.is_overdue && <span className="overdue-badge">⚠️ Overdue</span>}
        </span>
      ),
    },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Tasks</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Add Task</button>
      </div>
      <div className="filters-bar">
        <input
          type="text"
          className="filter-input"
          placeholder="Search tasks..."
          defaultValue={filters.search}
          onChange={(e) => handleSearchChange(e.target.value)}
        />
        <select
          className="filter-select"
          value={filters.application_id || ''}
          onChange={(e) => setFilters((f) => ({ ...f, application_id: e.target.value || undefined, page: 1 }))}
        >
          <option value="">All Applications</option>
          {applications.map((app) => (
            <option key={app.id} value={app.id}>{app.name}</option>
          ))}
        </select>
        <select
          className="filter-select"
          value={filters.status || ''}
          onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value as TaskStatus || undefined, page: 1 }))}
        >
          <option value="">All Statuses</option>
          {TASK_STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>{s.replace('_', ' ')}</option>
          ))}
        </select>
        <select
          className="filter-select"
          value={filters.priority || ''}
          onChange={(e) => setFilters((f) => ({ ...f, priority: e.target.value as TaskPriority || undefined, page: 1 }))}
        >
          <option value="">All Priorities</option>
          {TASK_PRIORITY_OPTIONS.map((p) => (
            <option key={p} value={p}>{p}</option>
          ))}
        </select>
        <input
          type="text"
          className="filter-input"
          placeholder="Filter by assignee..."
          defaultValue={filters.assignee}
          onChange={(e) => handleAssigneeChange(e.target.value)}
        />
      </div>
      {error && <div className="toast error">{error}</div>}
      <div className="card">
        <DataTable<TaskResponse>
          data={tasks}
          columns={columns}
          loading={loading}
          emptyMessage="No tasks found"
          onView={(task) => navigate(`/tasks/${task.id}`)}
          onEdit={openEdit}
          onDelete={handleDelete}
        />
        {totalPages > 1 && (
          <div className="pagination">
            <button className="pagination-btn" disabled={page === 1} onClick={() => setFilters((f) => ({ ...f, page: page - 1 }))}>Previous</button>
            <span className="pagination-info">Page {page} of {totalPages} ({total} total)</span>
            <button className="pagination-btn" disabled={page === totalPages} onClick={() => setFilters((f) => ({ ...f, page: page + 1 }))}>Next</button>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create Task</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Application</label>
                <select className="form-select" value={formData.application_id} onChange={(e) => setFormData({ ...formData, application_id: e.target.value })}>
                  <option value="">Select application...</option>
                  {applications.map((app) => (
                    <option key={app.id} value={app.id}>{app.name}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Title</label>
                <input className="form-input" value={formData.title} onChange={(e) => setFormData({ ...formData, title: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={formData.description || ''} onChange={(e) => setFormData({ ...formData, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Priority</label>
                <select className="form-select" value={formData.priority || 'medium'} onChange={(e) => setFormData({ ...formData, priority: e.target.value as TaskPriority })}>
                  {TASK_PRIORITY_OPTIONS.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Assignee</label>
                <input className="form-input" value={formData.assignee || ''} onChange={(e) => setFormData({ ...formData, assignee: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Due Date</label>
                <input type="date" className="form-input" value={formData.due_date || ''} onChange={(e) => setFormData({ ...formData, due_date: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={!formData.application_id || !formData.title}>Create</button>
            </div>
          </div>
        </div>
      )}
      {editingTask && (
        <div className="modal-overlay" onClick={() => setEditingTask(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Task</h2>
              <button className="modal-close" onClick={() => setEditingTask(null)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Title</label>
                <input className="form-input" value={editData.title || ''} onChange={(e) => setEditData({ ...editData, title: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={editData.description || ''} onChange={(e) => setEditData({ ...editData, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Status</label>
                <select className="form-select" value={editData.status} onChange={(e) => setEditData({ ...editData, status: e.target.value as TaskStatus })}>
                  {TASK_STATUS_OPTIONS.map((s) => (
                    <option key={s} value={s}>{s.replace('_', ' ')}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Priority</label>
                <select className="form-select" value={editData.priority} onChange={(e) => setEditData({ ...editData, priority: e.target.value as TaskPriority })}>
                  {TASK_PRIORITY_OPTIONS.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Assignee</label>
                <input className="form-input" value={editData.assignee || ''} onChange={(e) => setEditData({ ...editData, assignee: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Due Date</label>
                <input type="date" className="form-input" value={editData.due_date || ''} onChange={(e) => setEditData({ ...editData, due_date: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={editData.notes || ''} onChange={(e) => setEditData({ ...editData, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditingTask(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate}>Save</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.includes('Error') ? 'error' : 'success'}`}>{toast}</div>}
    </div>
  );
}