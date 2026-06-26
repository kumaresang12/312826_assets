import { useState, useEffect } from 'react';
import { list_tasks, list_components, create_task, update_task, delete_task } from '../api-client';
import type { TaskResponse, TaskCreate, TaskUpdate, TaskListParams, TaskStatus, TaskType, ComponentResponse } from '../types';
import { TASK_STATUS_OPTIONS, TASK_TYPE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function TasksPage() {
  const [tasks, setTasks] = useState<TaskResponse[]>([]);
  const [components, setComponents] = useState<ComponentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<TaskListParams>({});
  const [showModal, setShowModal] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskResponse | null>(null);
  const [form, setForm] = useState<TaskCreate>({ component_id: '', title: '', task_type: 'development' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async () => {
    try {
      const [tasksData, compsData] = await Promise.all([
        list_tasks(filters),
        list_components({ page_size: 100 })
      ]);
      setTasks(tasksData.items);
      setComponents(compsData.items);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData();
  }, [filters]);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const handleSearchChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const timeout = setTimeout(() => {
      setFilters(prev => ({ ...prev, search: value }));
    }, 300);
    setDebounce(timeout);
  };
  const handleAssigneeChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const timeout = setTimeout(() => {
      setFilters(prev => ({ ...prev, assignee: value }));
    }, 300);
    setDebounce(timeout);
  };
  const openCreateModal = () => {
    setEditingTask(null);
    setForm({ component_id: components[0]?.id || '', title: '', task_type: 'development', status: 'todo' });
    setShowModal(true);
  };
  const openEditModal = (task: TaskResponse) => {
    setEditingTask(task);
    setForm({
      component_id: task.component_id,
      title: task.title,
      description: task.description,
      task_type: task.task_type,
      status: task.status,
      priority: task.priority,
      assignee: task.assignee,
      due_date: task.due_date
    });
    setShowModal(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingTask) {
        const updated = await update_task(editingTask.id, form as TaskUpdate);
        setTasks(prev => prev.map(t => t.id === updated.id ? updated : t));
        showToast('Task updated', 'success');
      } else {
        const created = await create_task(form);
        setTasks(prev => [created, ...prev]);
        showToast('Task created', 'success');
      }
      setShowModal(false);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this task?')) return;
    try {
      await delete_task(id);
      setTasks(prev => prev.filter(t => t.id !== id));
      showToast('Task deleted', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const getStatusPillClass = (status: string) => {
    switch (status) {
      case 'todo': return 'pill pill-gray';
      case 'in_progress': return 'pill pill-blue';
      case 'review': return 'pill pill-yellow';
      case 'done': return 'pill pill-green';
      default: return 'pill pill-gray';
    }
  };
  const getTypePillClass = (type: string) => {
    switch (type) {
      case 'development': return 'pill pill-purple';
      case 'testing': return 'pill pill-cyan';
      case 'review': return 'pill pill-orange';
      case 'documentation': return 'pill pill-teal';
      case 'deployment': return 'pill pill-indigo';
      default: return 'pill pill-gray';
    }
  };
  const columns: Column<TaskResponse>[] = [
    { key: 'title', header: 'Title' },
    { key: 'component_name', header: 'Component' },
    { key: 'task_type', header: 'Type', render: (v) => <span className={getTypePillClass(v as string)}>{String(v)}</span> },
    { key: 'status', header: 'Status', render: (v) => <span className={getStatusPillClass(v as string)}>{String(v).replace('_', ' ')}</span> },
    { key: 'priority', header: 'Priority', render: (v) => v ? <span className={`priority-badge priority-${v}`}>{String(v)}</span> : '-' },
    { key: 'assignee', header: 'Assignee', render: (v) => v || '-' },
    { key: 'due_date', header: 'Due Date', render: (v, row) => v ? <span className={row.is_overdue ? 'text-danger' : ''}>{String(v)}</span> : '-' },
    { key: 'is_overdue', header: 'Overdue', render: (v) => v ? <span className="text-danger">⚠️</span> : '' },
    {
      key: 'id', header: 'Actions', render: (_, row) => (
        <div className="actions-cell">
          <button className="icon-btn" onClick={() => openEditModal(row)} title="Edit">✏️</button>
          <button className="icon-btn danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
        </div>
      )
    }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Tasks</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Add Task</button>
      </div>
      <div className="filters-bar">
        <input type="text" className="filter-input" placeholder="Search tasks..." onChange={e => handleSearchChange(e.target.value)} />
        <select className="filter-input" value={filters.component_id || ''} onChange={e => setFilters(prev => ({ ...prev, component_id: e.target.value || undefined }))}>
          <option value="">All Components</option>
          {components.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select className="filter-input" value={filters.status || ''} onChange={e => setFilters(prev => ({ ...prev, status: e.target.value as TaskStatus || undefined }))}>
          <option value="">All Statuses</option>
          {TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <input type="text" className="filter-input" placeholder="Filter by assignee..." onChange={e => handleAssigneeChange(e.target.value)} />
      </div>
      <div className="card">
        <DataTable
          data={tasks}
          columns={columns}
          loading={loading}
          rowClassName={(row) => row.is_overdue ? 'overdue' : ''}
          emptyMessage="No tasks found"
        />
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingTask ? 'Edit Task' : 'Add Task'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Component <span className="required">*</span></label>
                  <select className="form-input" value={form.component_id} onChange={e => setForm({ ...form, component_id: e.target.value })} required disabled={!!editingTask}>
                    <option value="">Select component</option>
                    {components.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Title <span className="required">*</span></label>
                  <input type="text" className="form-input" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-input" rows={3} value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Type <span className="required">*</span></label>
                    <select className="form-input" value={form.task_type} onChange={e => setForm({ ...form, task_type: e.target.value as TaskType })} required>
                      {TASK_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select className="form-input" value={form.status || 'todo'} onChange={e => setForm({ ...form, status: e.target.value as TaskStatus })}>
                      {TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                    </select>
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Priority</label>
                    <select className="form-input" value={form.priority || ''} onChange={e => setForm({ ...form, priority: e.target.value ? Number(e.target.value) : undefined })}>
                      <option value="">None</option>
                      {[1, 2, 3, 4, 5].map(p => <option key={p} value={p}>{p}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Assignee</label>
                    <input type="text" className="form-input" value={form.assignee || ''} onChange={e => setForm({ ...form, assignee: e.target.value })} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Due Date</label>
                  <input type="date" className="form-input" value={form.due_date || ''} onChange={e => setForm({ ...form, due_date: e.target.value })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}