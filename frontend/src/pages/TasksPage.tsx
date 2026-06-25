import { useState, useEffect } from 'react';
import { list_tasks, list_modules, create_task, update_task, delete_task } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import { TASK_STATUS_OPTIONS, TASK_PRIORITY_OPTIONS } from '../types';
import type { TaskResponse, TaskListParams, TaskCreate, TaskUpdate, ModuleResponse, TaskStatus, TaskPriority } from '../types';

export default function TasksPage() {
  const [tasks, setTasks] = useState<TaskResponse[]>([]);
  const [modules, setModules] = useState<ModuleResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<TaskListParams>({ page: 1, page_size: 20 });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [toast, setToast] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskResponse | null>(null);
  const [createForm, setCreateForm] = useState<TaskCreate>({ title: '', module_id: '', priority: 'medium' });
  const [editForm, setEditForm] = useState<TaskUpdate>({});
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadTasks = async (params: TaskListParams) => {
    setLoading(true);
    try {
      const data = await list_tasks(params);
      setTasks(data.items);
      setTotal(data.total);
      setTotalPages(data.total_pages);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadModules = async () => {
    try {
      const data = await list_modules({ page_size: 100 });
      setModules(data.items);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadModules();
  }, []);

  useEffect(() => {
    loadTasks(filters);
  }, [filters]);

  const handleSearchChange = (value: string) => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setFilters((f) => ({ ...f, search: value || undefined, page: 1 }));
    }, 300);
    setDebounceTimer(timer);
  };

  const handleFilterChange = (key: keyof TaskListParams, value: string) => {
    setFilters((f) => ({ ...f, [key]: value || undefined, page: 1 }));
  };

  const handleCreate = async () => {
    try {
      await create_task(createForm);
      setShowCreateModal(false);
      setCreateForm({ title: '', module_id: '', priority: 'medium' });
      setToast('Task created successfully');
      loadTasks(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleEdit = (task: TaskResponse) => {
    setEditingTask(task);
    setEditForm({
      title: task.title,
      description: task.description || '',
      priority: task.priority,
      status: task.status,
      assignee: task.assignee || '',
      due_date: task.due_date || '',
    });
    setShowEditModal(true);
  };

  const handleUpdate = async () => {
    if (!editingTask) return;
    try {
      await update_task(editingTask.id, editForm);
      setShowEditModal(false);
      setEditingTask(null);
      setToast('Task updated successfully');
      loadTasks(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this task?')) return;
    try {
      await delete_task(id);
      setToast('Task deleted successfully');
      loadTasks(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const getStatusPillClass = (status: TaskStatus) => {
    switch (status) {
      case 'todo': return 'pill pill-gray';
      case 'in_progress': return 'pill pill-blue';
      case 'review': return 'pill pill-yellow';
      case 'done': return 'pill pill-green';
      default: return 'pill pill-gray';
    }
  };

  const getPriorityPillClass = (priority: TaskPriority) => {
    switch (priority) {
      case 'low': return 'pill pill-gray';
      case 'medium': return 'pill pill-blue';
      case 'high': return 'pill pill-orange';
      case 'critical': return 'pill pill-red';
      default: return 'pill pill-gray';
    }
  };

  const columns: Column<TaskResponse>[] = [
    { key: 'task_number', header: 'Task #' },
    { key: 'title', header: 'Title' },
    { key: 'module_name', header: 'Module' },
    { key: 'priority', header: 'Priority', render: (v) => <span className={getPriorityPillClass(v as TaskPriority)}>{v as string}</span> },
    { key: 'status', header: 'Status', render: (v) => <span className={getStatusPillClass(v as TaskStatus)}>{(v as string).replace('_', ' ')}</span> },
    { key: 'assignee', header: 'Assignee', render: (v) => (v ? String(v) : '-') },
    {
      key: 'due_date',
      header: 'Due Date',
      render: (v, row) => (
        <span>
          {v ? String(v) : '-'}
          {row.is_overdue && <span className="overdue-badge">Overdue</span>}
        </span>
      ),
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="btn btn-icon" onClick={() => handleEdit(row)}>✏️</button>
          <button className="btn btn-icon" onClick={() => handleDelete(row.id)}>🗑️</button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Tasks</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ Add Task</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input type="text" className="filter-input" placeholder="Search by title..." onChange={(e) => handleSearchChange(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Module</label>
          <select className="filter-select" onChange={(e) => handleFilterChange('module_id', e.target.value)}>
            <option value="">All</option>
            {modules.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" onChange={(e) => handleFilterChange('status', e.target.value)}>
            <option value="">All</option>
            {TASK_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Priority</label>
          <select className="filter-select" onChange={(e) => handleFilterChange('priority', e.target.value)}>
            <option value="">All</option>
            {TASK_PRIORITY_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>
      </div>
      {loading ? (
        <div className="loading"><div className="spinner"></div></div>
      ) : (
        <>
          <DataTable data={tasks} columns={columns} keyField="id" />
          <div className="pagination">
            <button className="pagination-btn" disabled={filters.page === 1} onClick={() => setFilters((f) => ({ ...f, page: (f.page || 1) - 1 }))}>Previous</button>
            <span className="pagination-info">Page {filters.page} of {totalPages} ({total} items)</span>
            <button className="pagination-btn" disabled={filters.page === totalPages} onClick={() => setFilters((f) => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
          </div>
        </>
      )}
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create Task</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Title</label>
                <input type="text" className="form-input" value={createForm.title} onChange={(e) => setCreateForm({ ...createForm, title: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={createForm.description || ''} onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Module</label>
                <select className="form-select" value={createForm.module_id} onChange={(e) => setCreateForm({ ...createForm, module_id: e.target.value })}>
                  <option value="">Select module...</option>
                  {modules.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Priority</label>
                <select className="form-select" value={createForm.priority} onChange={(e) => setCreateForm({ ...createForm, priority: e.target.value as TaskPriority })}>
                  {TASK_PRIORITY_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Assignee</label>
                <input type="text" className="form-input" value={createForm.assignee || ''} onChange={(e) => setCreateForm({ ...createForm, assignee: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Due Date</label>
                <input type="date" className="form-input" value={createForm.due_date || ''} onChange={(e) => setCreateForm({ ...createForm, due_date: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={!createForm.title || !createForm.module_id}>Create</button>
            </div>
          </div>
        </div>
      )}
      {showEditModal && editingTask && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Task</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Title</label>
                <input type="text" className="form-input" value={editForm.title || ''} onChange={(e) => setEditForm({ ...editForm, title: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={editForm.description || ''} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Priority</label>
                <select className="form-select" value={editForm.priority} onChange={(e) => setEditForm({ ...editForm, priority: e.target.value as TaskPriority })}>
                  {TASK_PRIORITY_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={editForm.status} onChange={(e) => setEditForm({ ...editForm, status: e.target.value as TaskStatus })}>
                  {TASK_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Assignee</label>
                <input type="text" className="form-input" value={editForm.assignee || ''} onChange={(e) => setEditForm({ ...editForm, assignee: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Due Date</label>
                <input type="date" className="form-input" value={editForm.due_date || ''} onChange={(e) => setEditForm({ ...editForm, due_date: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate}>Update</button>
            </div>
          </div>
        </div>
      )}
      {toast && (
        <div className={`toast ${toast.includes('success') ? 'success' : 'error'}`} onClick={() => setToast(null)}>
          {toast}
        </div>
      )}
    </div>
  );
}