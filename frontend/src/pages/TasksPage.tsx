import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_tasks, list_waves, create_task, update_task, delete_task } from '../api-client';
import type { TaskResponse, TaskCreate, TaskUpdate, TaskListParams, TaskStatus, TaskPriority, WaveResponse } from '../types';
import { TASK_STATUS_OPTIONS, TASK_PRIORITY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

function getTaskStatusPillClass(status: TaskStatus): string {
  switch (status) {
    case 'todo': return 'pill pill-gray';
    case 'in_progress': return 'pill pill-blue';
    case 'in_review': return 'pill pill-purple';
    case 'completed': return 'pill pill-green';
    case 'blocked': return 'pill pill-red';
    default: return 'pill pill-gray';
  }
}

function getPriorityPillClass(priority: TaskPriority): string {
  switch (priority) {
    case 'low': return 'pill pill-gray';
    case 'medium': return 'pill pill-blue';
    case 'high': return 'pill pill-orange';
    case 'critical': return 'pill pill-red';
    default: return 'pill pill-gray';
  }
}

export default function TasksPage() {
  const [searchParams] = useSearchParams();
  const [tasks, setTasks] = useState<TaskResponse[]>([]);
  const [waves, setWaves] = useState<WaveResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<TaskResponse | null>(null);
  const [statusDropdownId, setStatusDropdownId] = useState<string | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [filters, setFilters] = useState<TaskListParams>({
    search: searchParams.get('search') || undefined,
    wave_id: searchParams.get('wave_id') || undefined,
    status: (searchParams.get('status') as TaskStatus) || undefined,
    priority: (searchParams.get('priority') as TaskPriority) || undefined,
    assignee: searchParams.get('assignee') || undefined
  });
  const [form, setForm] = useState<TaskCreate>({
    wave_id: '',
    title: '',
    description: null,
    status: 'todo',
    priority: 'medium',
    assignee: null,
    due_date: null,
    estimated_hours: null
  });

  const loadData = async (params: TaskListParams) => {
    setLoading(true);
    try {
      const [tasksRes, wavesRes] = await Promise.all([
        list_tasks(params),
        list_waves({ page_size: 100 })
      ]);
      setTasks(tasksRes.items);
      setWaves(wavesRes.items);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(filters);
  }, [filters]);

  const handleSearchChange = (value: string, field: 'search' | 'assignee') => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setFilters(f => ({ ...f, [field]: value || undefined }));
    }, 300);
    setDebounceTimer(timer);
  };

  const openCreateModal = () => {
    setEditItem(null);
    setForm({
      wave_id: filters.wave_id || (waves[0]?.id || ''),
      title: '',
      description: null,
      status: 'todo',
      priority: 'medium',
      assignee: null,
      due_date: null,
      estimated_hours: null
    });
    setModalOpen(true);
  };

  const openEditModal = (task: TaskResponse) => {
    setEditItem(task);
    setForm({
      wave_id: task.wave_id,
      title: task.title,
      description: task.description,
      status: task.status,
      priority: task.priority,
      assignee: task.assignee,
      due_date: task.due_date,
      estimated_hours: task.estimated_hours
    });
    setModalOpen(true);
  };

  const handleSubmit = async () => {
    try {
      if (editItem) {
        const updateData: TaskUpdate = {
          title: form.title,
          description: form.description,
          status: form.status,
          priority: form.priority,
          assignee: form.assignee,
          due_date: form.due_date,
          estimated_hours: form.estimated_hours
        };
        const updated = await update_task(editItem.id, updateData);
        setTasks(items => items.map(t => t.id === updated.id ? updated : t));
        setToast('Task updated');
      } else {
        const created = await create_task(form);
        setTasks(items => [...items, created]);
        setToast('Task created');
      }
      setModalOpen(false);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this task?')) return;
    try {
      await delete_task(id);
      setTasks(items => items.filter(t => t.id !== id));
      setToast('Task deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleInlineStatusChange = async (taskId: string, newStatus: TaskStatus) => {
    try {
      const updated = await update_task(taskId, { status: newStatus });
      setTasks(items => items.map(t => t.id === updated.id ? updated : t));
      setStatusDropdownId(null);
      setToast('Status updated');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const columns: Column<TaskResponse>[] = [
    { key: 'title', header: 'Title' },
    { key: 'application_name', header: 'Application' },
    { key: 'wave_name', header: 'Wave' },
    {
      key: 'status',
      header: 'Status',
      render: (v, row) => (
        <div className="inline-status" onClick={e => e.stopPropagation()}>
          <span
            className={getTaskStatusPillClass(v as TaskStatus)}
            style={{ cursor: 'pointer' }}
            onClick={() => setStatusDropdownId(statusDropdownId === row.id ? null : row.id)}
          >
            {v}
          </span>
          {statusDropdownId === row.id && (
            <div className="status-dropdown">
              {TASK_STATUS_OPTIONS.map(s => (
                <div
                  key={s}
                  className="status-option"
                  onClick={() => handleInlineStatusChange(row.id, s)}
                >
                  <span className={getTaskStatusPillClass(s)}>{s}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )
    },
    {
      key: 'priority',
      header: 'Priority',
      render: (v) => <span className={getPriorityPillClass(v as TaskPriority)}>{v}</span>
    },
    { key: 'assignee', header: 'Assignee', render: (v) => v || '-' },
    {
      key: 'due_date',
      header: 'Due Date',
      render: (v, row) => (
        <span className={row.is_overdue ? 'overdue' : ''}>
          {v || '-'}
          {row.is_overdue && ' ⚠️'}
        </span>
      )
    },
    {
      key: 'is_overdue',
      header: 'Overdue',
      render: (v) => v ? <span className="pill pill-red">Yes</span> : <span className="pill pill-gray">No</span>
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions" onClick={e => e.stopPropagation()}>
          <button className="action-btn" onClick={() => openEditModal(row)}>✏️</button>
          <button className="action-btn danger" onClick={() => handleDelete(row.id)}>🗑️</button>
        </div>
      )
    }
  ];

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  useEffect(() => {
    const handleClickOutside = () => setStatusDropdownId(null);
    if (statusDropdownId) {
      document.addEventListener('click', handleClickOutside);
      return () => document.removeEventListener('click', handleClickOutside);
    }
  }, [statusDropdownId]);

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Tasks</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Add Task</button>
      </div>

      <div className="filters">
        <input
          type="text"
          className="filter-input"
          placeholder="Search by title..."
          defaultValue={filters.search || ''}
          onChange={e => handleSearchChange(e.target.value, 'search')}
        />
        <select
          className="filter-input"
          value={filters.wave_id || ''}
          onChange={e => setFilters(f => ({ ...f, wave_id: e.target.value || undefined }))}
        >
          <option value="">All Waves</option>
          {waves.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
        </select>
        <select
          className="filter-input"
          value={filters.status || ''}
          onChange={e => setFilters(f => ({ ...f, status: (e.target.value as TaskStatus) || undefined }))}
        >
          <option value="">All Statuses</option>
          {TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select
          className="filter-input"
          value={filters.priority || ''}
          onChange={e => setFilters(f => ({ ...f, priority: (e.target.value as TaskPriority) || undefined }))}
        >
          <option value="">All Priorities</option>
          {TASK_PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
        </select>
        <input
          type="text"
          className="filter-input"
          placeholder="Filter by assignee..."
          defaultValue={filters.assignee || ''}
          onChange={e => handleSearchChange(e.target.value, 'assignee')}
        />
      </div>

      <div className="card">
        <DataTable
          data={tasks}
          columns={columns}
          loading={loading}
          emptyMessage="No tasks found. Create your first task!"
        />
      </div>

      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Task' : 'Create Task'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <div className="modal-body">
              {!editItem && (
                <div className="form-group">
                  <label className="form-label required">Wave</label>
                  <select
                    className="form-select"
                    value={form.wave_id}
                    onChange={e => setForm(f => ({ ...f, wave_id: e.target.value }))}
                  >
                    <option value="">Select wave...</option>
                    {waves.map(w => <option key={w.id} value={w.id}>{w.name} ({w.application_name})</option>)}
                  </select>
                </div>
              )}
              <div className="form-group">
                <label className="form-label required">Title</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.title}
                  onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-textarea"
                  value={form.description || ''}
                  onChange={e => setForm(f => ({ ...f, description: e.target.value || null }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select
                  className="form-select"
                  value={form.status || 'todo'}
                  onChange={e => setForm(f => ({ ...f, status: e.target.value as TaskStatus }))}
                >
                  {TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Priority</label>
                <select
                  className="form-select"
                  value={form.priority || 'medium'}
                  onChange={e => setForm(f => ({ ...f, priority: e.target.value as TaskPriority }))}
                >
                  {TASK_PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Assignee</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.assignee || ''}
                  onChange={e => setForm(f => ({ ...f, assignee: e.target.value || null }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Due Date</label>
                <input
                  type="date"
                  className="form-input"
                  value={form.due_date || ''}
                  onChange={e => setForm(f => ({ ...f, due_date: e.target.value || null }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Estimated Hours</label>
                <input
                  type="number"
                  className="form-input"
                  min={0}
                  step={0.5}
                  value={form.estimated_hours || ''}
                  onChange={e => setForm(f => ({ ...f, estimated_hours: e.target.value ? Number(e.target.value) : null }))}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit}>
                {editItem ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}