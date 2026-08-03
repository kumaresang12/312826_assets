import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_migration_tasks, create_migration_task, update_migration_task, delete_migration_task } from '../api-client';
import type { MigrationTaskResponse, MigrationTaskCreate, MigrationTaskUpdate, MigrationTaskListParams, TaskStatus, TaskPriority, Module } from '../types';
import { TASK_STATUS_OPTIONS, TASK_PRIORITY_OPTIONS, MODULE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function MigrationTasksPage() {
  const navigate = useNavigate();
  const [tasks, setTasks] = useState<MigrationTaskResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<MigrationTaskListParams>({});
  const [showCreate, setShowCreate] = useState(false);
  const [editTask, setEditTask] = useState<MigrationTaskResponse | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [statusDropdown, setStatusDropdown] = useState<string | null>(null);
  const [createForm, setCreateForm] = useState<MigrationTaskCreate>({
    name: '',
    module: 'dashboard',
    sprint: 1,
    priority: 'medium',
  });
  const [editForm, setEditForm] = useState<MigrationTaskUpdate>({});
  const loadTasks = async (params: MigrationTaskListParams) => {
    setLoading(true);
    try {
      const res = await list_migration_tasks(params);
      setTasks(res.items);
      setTotal(res.total);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadTasks(filters);
  }, [filters]);
  const handleSearch = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    const timeout = setTimeout(() => {
      setFilters(prev => ({ ...prev, search: value || undefined }));
    }, 300);
    setSearchDebounce(timeout);
  };
  const handleCreate = async () => {
    try {
      await create_migration_task(createForm);
      setShowCreate(false);
      setCreateForm({ name: '', module: 'dashboard', sprint: 1, priority: 'medium' });
      setToast('Task created successfully');
      loadTasks(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleEdit = async () => {
    if (!editTask) return;
    try {
      await update_migration_task(editTask.id, editForm);
      setEditTask(null);
      setEditForm({});
      setToast('Task updated successfully');
      loadTasks(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this task?')) return;
    try {
      await delete_migration_task(id);
      setToast('Task deleted successfully');
      loadTasks(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleStatusChange = async (task: MigrationTaskResponse, newStatus: TaskStatus) => {
    try {
      await update_migration_task(task.id, { status: newStatus });
      setStatusDropdown(null);
      loadTasks(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openEdit = (task: MigrationTaskResponse) => {
    setEditTask(task);
    setEditForm({
      name: task.name,
      description: task.description || '',
      module: task.module,
      sprint: task.sprint,
      priority: task.priority,
      status: task.status,
      estimated_hours: task.estimated_hours || undefined,
      actual_hours: task.actual_hours || undefined,
      assignee: task.assignee || '',
      notes: task.notes || '',
    });
  };
  const statusClass = (status: TaskStatus) => {
    switch (status) {
      case 'pending': return 'pill-gray';
      case 'in_progress': return 'pill-blue';
      case 'completed': return 'pill-green';
      case 'blocked': return 'pill-red';
    }
  };
  const priorityClass = (priority: TaskPriority) => {
    switch (priority) {
      case 'low': return 'pill-gray';
      case 'medium': return 'pill-yellow';
      case 'high': return 'pill-orange';
      case 'critical': return 'pill-red';
    }
  };
  const columns: Column<MigrationTaskResponse>[] = [
    { key: 'task_number', header: 'ID' },
    { key: 'name', header: 'Name' },
    { key: 'module', header: 'Module' },
    { key: 'sprint', header: 'Sprint', render: v => `Sprint ${v}` },
    {
      key: 'priority',
      header: 'Priority',
      render: v => <span className={`pill ${priorityClass(v as TaskPriority)}`}>{v}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (v, row) => (
        <div className="status-dropdown">
          <span
            className={`pill ${statusClass(v as TaskStatus)}`}
            style={{ cursor: 'pointer' }}
            onClick={e => { e.stopPropagation(); setStatusDropdown(statusDropdown === row.id ? null : row.id); }}
          >
            {v}
          </span>
          {statusDropdown === row.id && (
            <div className="status-dropdown-menu">
              {TASK_STATUS_OPTIONS.map(s => (
                <div key={s} className="status-dropdown-item" onClick={e => { e.stopPropagation(); handleStatusChange(row, s); }}>
                  {s}
                </div>
              ))}
            </div>
          )}
        </div>
      ),
    },
    { key: 'assignee', header: 'Assignee', render: v => v || '-' },
    { key: 'estimated_hours', header: 'Est. Hours', render: v => v ?? '-' },
    { key: 'actual_hours', header: 'Actual Hours', render: v => v ?? '-' },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Tasks</h1>
        <button className="btn btn-primary" onClick={() => setShowCreate(true)}>+ Add Task</button>
      </div>
      <div className="card">
        <div className="filters">
          <div className="filter-group">
            <label className="filter-label">Search</label>
            <input className="filter-input" placeholder="Search tasks..." onChange={e => handleSearch(e.target.value)} />
          </div>
          <div className="filter-group">
            <label className="filter-label">Status</label>
            <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(p => ({ ...p, status: e.target.value as TaskStatus || undefined }))}>
              <option value="">All</option>
              {TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div className="filter-group">
            <label className="filter-label">Sprint</label>
            <select className="filter-select" value={filters.sprint || ''} onChange={e => setFilters(p => ({ ...p, sprint: e.target.value ? Number(e.target.value) : undefined }))}>
              <option value="">All</option>
              {Array.from({ length: 12 }, (_, i) => i + 1).map(s => <option key={s} value={s}>Sprint {s}</option>)}
            </select>
          </div>
          <div className="filter-group">
            <label className="filter-label">Priority</label>
            <select className="filter-select" value={filters.priority || ''} onChange={e => setFilters(p => ({ ...p, priority: e.target.value as TaskPriority || undefined }))}>
              <option value="">All</option>
              {TASK_PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>
        </div>
        {loading ? (
          <div className="loading">Loading...</div>
        ) : tasks.length === 0 ? (
          <div className="empty-state">No migration tasks found</div>
        ) : (
          <DataTable
            data={tasks}
            columns={columns}
            onRowClick={row => navigate(`/tasks/${row.id}`)}
            actions={row => (
              <>
                <button className="icon-btn" onClick={() => openEdit(row)} title="Edit">✏️</button>
                <button className="icon-btn danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
              </>
            )}
          />
        )}
        {total > 0 && <div style={{ marginTop: '1rem', color: 'var(--text-muted)', fontSize: '0.875rem' }}>Total: {total} tasks</div>}
      </div>
      {showCreate && (
        <div className="modal-overlay" onClick={() => setShowCreate(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create Migration Task</h2>
              <button className="modal-close" onClick={() => setShowCreate(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={createForm.name} onChange={e => setCreateForm(p => ({ ...p, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={createForm.description || ''} onChange={e => setCreateForm(p => ({ ...p, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Module</label>
                <select className="form-select" value={createForm.module} onChange={e => setCreateForm(p => ({ ...p, module: e.target.value as Module }))}>
                  {MODULE_OPTIONS.map(m => <option key={m} value={m}>{m}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Sprint</label>
                <select className="form-select" value={createForm.sprint} onChange={e => setCreateForm(p => ({ ...p, sprint: Number(e.target.value) }))}>
                  {Array.from({ length: 12 }, (_, i) => i + 1).map(s => <option key={s} value={s}>Sprint {s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Priority</label>
                <select className="form-select" value={createForm.priority} onChange={e => setCreateForm(p => ({ ...p, priority: e.target.value as TaskPriority }))}>
                  {TASK_PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Estimated Hours</label>
                <input className="form-input" type="number" min="0" value={createForm.estimated_hours || ''} onChange={e => setCreateForm(p => ({ ...p, estimated_hours: e.target.value ? Number(e.target.value) : undefined }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Assignee</label>
                <input className="form-input" value={createForm.assignee || ''} onChange={e => setCreateForm(p => ({ ...p, assignee: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={!createForm.name}>Create</button>
            </div>
          </div>
        </div>
      )}
      {editTask && (
        <div className="modal-overlay" onClick={() => setEditTask(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Task: {editTask.task_number}</h2>
              <button className="modal-close" onClick={() => setEditTask(null)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={editForm.name || ''} onChange={e => setEditForm(p => ({ ...p, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={editForm.description || ''} onChange={e => setEditForm(p => ({ ...p, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Module</label>
                <select className="form-select" value={editForm.module || ''} onChange={e => setEditForm(p => ({ ...p, module: e.target.value as Module }))}>
                  {MODULE_OPTIONS.map(m => <option key={m} value={m}>{m}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Sprint</label>
                <select className="form-select" value={editForm.sprint || ''} onChange={e => setEditForm(p => ({ ...p, sprint: Number(e.target.value) }))}>
                  {Array.from({ length: 12 }, (_, i) => i + 1).map(s => <option key={s} value={s}>Sprint {s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Priority</label>
                <select className="form-select" value={editForm.priority || ''} onChange={e => setEditForm(p => ({ ...p, priority: e.target.value as TaskPriority }))}>
                  {TASK_PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Status</label>
                <select className="form-select" value={editForm.status || ''} onChange={e => setEditForm(p => ({ ...p, status: e.target.value as TaskStatus }))}>
                  {TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Estimated Hours</label>
                <input className="form-input" type="number" min="0" value={editForm.estimated_hours || ''} onChange={e => setEditForm(p => ({ ...p, estimated_hours: e.target.value ? Number(e.target.value) : undefined }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Actual Hours</label>
                <input className="form-input" type="number" min="0" value={editForm.actual_hours || ''} onChange={e => setEditForm(p => ({ ...p, actual_hours: e.target.value ? Number(e.target.value) : undefined }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Assignee</label>
                <input className="form-input" value={editForm.assignee || ''} onChange={e => setEditForm(p => ({ ...p, assignee: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={editForm.notes || ''} onChange={e => setEditForm(p => ({ ...p, notes: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditTask(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit}>Save Changes</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}