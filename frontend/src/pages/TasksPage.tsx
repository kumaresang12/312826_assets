import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { list_tasks, create_task, update_task, delete_task, list_services } from '../api-client';
import type { TaskResponse, TaskCreate, TaskUpdate, TaskListParams, TaskStatus, TaskPriority, ServiceResponse } from '../types';
import { TASK_STATUS_OPTIONS, TASK_PRIORITY_OPTIONS } from '../types';

const statusPillClass: Record<TaskStatus, string> = {
  todo: 'pill-gray',
  in_progress: 'pill-blue',
  review: 'pill-yellow',
  done: 'pill-green'
};

const priorityPillClass: Record<TaskPriority, string> = {
  low: 'pill-gray',
  medium: 'pill-blue',
  high: 'pill-orange',
  critical: 'pill-red'
};

export default function TasksPage() {
  const [tasks, setTasks] = useState<TaskResponse[]>([]);
  const [services, setServices] = useState<ServiceResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<TaskListParams>({});
  const [searchInput, setSearchInput] = useState('');
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [editItem, setEditItem] = useState<TaskResponse | null>(null);
  const [createForm, setCreateForm] = useState<TaskCreate>({ service_id: '', title: '', priority: 'medium' });
  const [editForm, setEditForm] = useState<TaskUpdate>({});
  const [saving, setSaving] = useState(false);

  const loadData = async (params: TaskListParams) => {
    setLoading(true);
    try {
      const res = await list_tasks(params);
      setTasks(res.items);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadServices = async () => {
    try {
      const res = await list_services({ page_size: 100 });
      setServices(res.items);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadServices();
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
    setSearchInput(value);
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => {
      setFilters(prev => ({ ...prev, search: value || undefined }));
    }, 300));
  };

  const handleServiceFilter = (value: string) => {
    setFilters(prev => ({ ...prev, service_id: value || undefined }));
  };

  const handleStatusFilter = (value: string) => {
    setFilters(prev => ({ ...prev, status: (value || undefined) as TaskStatus | undefined }));
  };

  const handlePriorityFilter = (value: string) => {
    setFilters(prev => ({ ...prev, priority: (value || undefined) as TaskPriority | undefined }));
  };

  const handleCreate = async () => {
    if (!createForm.service_id || !createForm.title) return;
    setSaving(true);
    try {
      await create_task(createForm);
      setShowCreate(false);
      setCreateForm({ service_id: '', title: '', priority: 'medium' });
      setToast('Task created');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = async () => {
    if (!editItem) return;
    setSaving(true);
    try {
      await update_task(editItem.id, editForm);
      setEditItem(null);
      setToast('Task updated');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this task?')) return;
    try {
      await delete_task(id);
      setToast('Task deleted');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const openEdit = (item: TaskResponse) => {
    setEditItem(item);
    setEditForm({
      title: item.title,
      description: item.description || '',
      status: item.status,
      priority: item.priority,
      assignee: item.assignee || '',
      due_date: item.due_date || ''
    });
  };

  const columns: Column<TaskResponse>[] = [
    { key: 'title', header: 'Title' },
    { key: 'service_name', header: 'Service' },
    {
      key: 'status',
      header: 'Status',
      render: (val) => <span className={`pill ${statusPillClass[val as TaskStatus]}`}>{String(val).replace('_', ' ')}</span>
    },
    {
      key: 'priority',
      header: 'Priority',
      render: (val) => <span className={`pill ${priorityPillClass[val as TaskPriority]}`}>{String(val)}</span>
    },
    { key: 'assignee', header: 'Assignee', render: (val) => val || '—' },
    { key: 'due_date', header: 'Due Date', render: (val) => val ? new Date(val as string).toLocaleDateString() : '—' },
    {
      key: 'is_overdue',
      header: 'Overdue',
      render: (val) => val ? <span className="overdue-badge">OVERDUE</span> : null
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="btn btn-icon btn-sm" onClick={() => openEdit(row)}>✏️</button>
          <button className="btn btn-icon btn-sm" onClick={() => handleDelete(row.id)}>🗑️</button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Tasks</h1>
        <button className="btn btn-primary" onClick={() => setShowCreate(true)}>+ Add Task</button>
      </div>
      <div className="filters">
        <input
          type="text"
          className="filter-input"
          placeholder="Search by title..."
          value={searchInput}
          onChange={e => handleSearchChange(e.target.value)}
        />
        <select className="filter-select" onChange={e => handleServiceFilter(e.target.value)}>
          <option value="">All Services</option>
          {services.map(s => (
            <option key={s.id} value={s.id}>{s.name}</option>
          ))}
        </select>
        <select className="filter-select" onChange={e => handleStatusFilter(e.target.value)}>
          <option value="">All Statuses</option>
          {TASK_STATUS_OPTIONS.map(s => (
            <option key={s} value={s}>{s.replace('_', ' ')}</option>
          ))}
        </select>
        <select className="filter-select" onChange={e => handlePriorityFilter(e.target.value)}>
          <option value="">All Priorities</option>
          {TASK_PRIORITY_OPTIONS.map(p => (
            <option key={p} value={p}>{p}</option>
          ))}
        </select>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading">Loading...</div>
        ) : error ? (
          <div className="error">{error}</div>
        ) : (
          <DataTable<TaskResponse> data={tasks} columns={columns} />
        )}
      </div>

      {showCreate && (
        <div className="modal-overlay" onClick={() => setShowCreate(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Add Task</span>
              <button className="modal-close" onClick={() => setShowCreate(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Service</label>
                <select
                  className="form-select"
                  value={createForm.service_id}
                  onChange={e => setCreateForm({ ...createForm, service_id: e.target.value })}
                >
                  <option value="">Select a service</option>
                  {services.map(s => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Title</label>
                <input
                  className="form-input"
                  value={createForm.title}
                  onChange={e => setCreateForm({ ...createForm, title: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-textarea"
                  value={createForm.description || ''}
                  onChange={e => setCreateForm({ ...createForm, description: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label required">Priority</label>
                <select
                  className="form-select"
                  value={createForm.priority}
                  onChange={e => setCreateForm({ ...createForm, priority: e.target.value as TaskPriority })}
                >
                  {TASK_PRIORITY_OPTIONS.map(p => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Assignee</label>
                <input
                  className="form-input"
                  value={createForm.assignee || ''}
                  onChange={e => setCreateForm({ ...createForm, assignee: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Due Date</label>
                <input
                  type="date"
                  className="form-input"
                  value={createForm.due_date || ''}
                  onChange={e => setCreateForm({ ...createForm, due_date: e.target.value })}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={saving}>
                {saving ? 'Saving...' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}

      {editItem && (
        <div className="modal-overlay" onClick={() => setEditItem(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Edit Task</span>
              <button className="modal-close" onClick={() => setEditItem(null)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Title</label>
                <input
                  className="form-input"
                  value={editForm.title || ''}
                  onChange={e => setEditForm({ ...editForm, title: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-textarea"
                  value={editForm.description || ''}
                  onChange={e => setEditForm({ ...editForm, description: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select
                  className="form-select"
                  value={editForm.status || ''}
                  onChange={e => setEditForm({ ...editForm, status: e.target.value as TaskStatus })}
                >
                  {TASK_STATUS_OPTIONS.map(s => (
                    <option key={s} value={s}>{s.replace('_', ' ')}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Priority</label>
                <select
                  className="form-select"
                  value={editForm.priority || ''}
                  onChange={e => setEditForm({ ...editForm, priority: e.target.value as TaskPriority })}
                >
                  {TASK_PRIORITY_OPTIONS.map(p => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Assignee</label>
                <input
                  className="form-input"
                  value={editForm.assignee || ''}
                  onChange={e => setEditForm({ ...editForm, assignee: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Due Date</label>
                <input
                  type="date"
                  className="form-input"
                  value={editForm.due_date || ''}
                  onChange={e => setEditForm({ ...editForm, due_date: e.target.value })}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditItem(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit} disabled={saving}>
                {saving ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}