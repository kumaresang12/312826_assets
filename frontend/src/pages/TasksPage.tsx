import { useState, useEffect } from 'react';
import { get_tasks, get_categories, create_task, update_task, delete_task } from '../api-client';
import DataTable, { type Column } from '../components/DataTable';
import type { TaskResponse, CategoryResponse, TaskListParams, CreateTaskRequest, UpdateTaskRequest, Status, Priority } from '../types';
import { STATUS_OPTIONS, PRIORITY_OPTIONS } from '../types';

export default function TasksPage() {
  const [tasks, setTasks] = useState<TaskResponse[]>([]);
  const [categories, setCategories] = useState<CategoryResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<TaskListParams>({});
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskResponse | null>(null);
  const [formData, setFormData] = useState<CreateTaskRequest>({
    title: '',
    description: '',
    priority: 'medium',
    status: 'pending'
  });

  const loadData = async (filterParams: TaskListParams = {}) => {
    try {
      setLoading(true);
      const [tasksData, categoriesData] = await Promise.all([
        get_tasks(filterParams),
        get_categories()
      ]);
      setTasks(tasksData.tasks);
      setCategories(categoriesData);
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(filters);
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const newTask = await create_task(formData);
      setTasks([newTask, ...tasks]);
      setShowCreateModal(false);
      setFormData({ title: '', description: '', priority: 'medium', status: 'pending' });
      setToast('Task created successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleEditTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTask) return;
    try {
      const updatedTask = await update_task(editingTask.id, formData as UpdateTaskRequest);
      setTasks(tasks.map(t => t.id === editingTask.id ? updatedTask : t));
      setEditingTask(null);
      setToast('Task updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleDeleteTask = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this task?')) return;
    try {
      await delete_task(id);
      setTasks(tasks.filter(t => t.id !== id));
      setToast('Task deleted successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleStatusChange = async (task: TaskResponse, newStatus: Status) => {
    try {
      const updatedTask = await update_task(task.id, { ...task, status: newStatus });
      setTasks(tasks.map(t => t.id === task.id ? updatedTask : t));
      setToast('Task status updated');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handlePriorityChange = async (task: TaskResponse, newPriority: Priority) => {
    try {
      const updatedTask = await update_task(task.id, { ...task, priority: newPriority });
      setTasks(tasks.map(t => t.id === task.id ? updatedTask : t));
      setToast('Task priority updated');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const openEditModal = (task: TaskResponse) => {
    setEditingTask(task);
    setFormData({
      title: task.title,
      description: task.description || '',
      category_id: task.category_id,
      priority: task.priority,
      due_date: task.due_date,
      status: task.status
    });
  };

  const columns: Column<TaskResponse>[] = [
    {
      key: 'title',
      header: 'Title',
      render: (value, row) => (
        <span className={row.is_overdue ? 'overdue' : ''}>{String(value)}</span>
      )
    },
    {
      key: 'category_name',
      header: 'Category',
      render: (value) => value || 'No Category'
    },
    {
      key: 'priority',
      header: 'Priority',
      render: (value, row) => (
        <select
          className={`badge badge-${value}`}
          value={String(value)}
          onChange={(e) => handlePriorityChange(row, e.target.value as Priority)}
        >
          {PRIORITY_OPTIONS.map(p => (
            <option key={p} value={p}>{p}</option>
          ))}
        </select>
      )
    },
    {
      key: 'due_date',
      header: 'Due Date',
      render: (value) => value ? new Date(String(value)).toLocaleDateString() : 'No due date'
    },
    {
      key: 'status',
      header: 'Status',
      render: (value, row) => (
        <select
          className={`status-pill status-${value}`}
          value={String(value)}
          onChange={(e) => handleStatusChange(row, e.target.value as Status)}
        >
          {STATUS_OPTIONS.map(s => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      )
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="icon-btn" onClick={() => openEditModal(row)}>✏️</button>
          <button className="icon-btn" onClick={() => handleDeleteTask(row.id)}>🗑️</button>
        </div>
      )
    }
  ];

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Tasks</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          + Add Task
        </button>
      </div>

      {error && (
        <div style={{ color: 'var(--danger)', marginBottom: '16px' }}>
          Error: {error}
        </div>
      )}

      <div className="filters">
        <div className="form-group">
          <label className="form-label">Status</label>
          <select
            className="form-select"
            value={filters.status || ''}
            onChange={(e) => setFilters({ ...filters, status: e.target.value as Status || undefined })}
          >
            <option value="">All</option>
            {STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label className="form-label">Category</label>
          <select
            className="form-select"
            value={filters.category_id || ''}
            onChange={(e) => setFilters({ ...filters, category_id: e.target.value || undefined })}
          >
            <option value="">All</option>
            {categories.map(cat => (
              <option key={cat.id} value={cat.id}>{cat.name}</option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label className="form-label">Priority</label>
          <select
            className="form-select"
            value={filters.priority || ''}
            onChange={(e) => setFilters({ ...filters, priority: e.target.value as Priority || undefined })}
          >
            <option value="">All</option>
            {PRIORITY_OPTIONS.map(priority => (
              <option key={priority} value={priority}>{priority}</option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label className="form-label">Search</label>
          <input
            type="text"
            className="form-input"
            value={filters.search || ''}
            onChange={(e) => setFilters({ ...filters, search: e.target.value || undefined })}
            placeholder="Search tasks..."
          />
        </div>

        <button className="icon-btn" onClick={() => loadData(filters)}>🔄</button>
      </div>

      <div className="card">
        <DataTable
          data={tasks}
          columns={columns}
          emptyMessage="No tasks found."
        />
      </div>

      {(showCreateModal || editingTask) && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">
                {editingTask ? 'Edit Task' : 'Create Task'}
              </h2>
              <button
                className="modal-close"
                onClick={() => {
                  setShowCreateModal(false);
                  setEditingTask(null);
                  setFormData({ title: '', description: '', priority: 'medium', status: 'pending' });
                }}
              >
                ×
              </button>
            </div>
            <div className="modal-body">
              <form className="form" onSubmit={editingTask ? handleEditTask : handleCreateTask}>
                <div className="form-group">
                  <label className="form-label">Title *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-input"
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    rows={3}
                  />
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Category</label>
                    <select
                      className="form-select"
                      value={formData.category_id || ''}
                      onChange={(e) => setFormData({ ...formData, category_id: e.target.value || null })}
                    >
                      <option value="">No Category</option>
                      {categories.map(cat => (
                        <option key={cat.id} value={cat.id}>{cat.name}</option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Priority</label>
                    <select
                      className="form-select"
                      value={formData.priority}
                      onChange={(e) => setFormData({ ...formData, priority: e.target.value as Priority })}
                    >
                      {PRIORITY_OPTIONS.map(p => (
                        <option key={p} value={p}>{p}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Due Date</label>
                    <input
                      type="datetime-local"
                      className="form-input"
                      value={formData.due_date || ''}
                      onChange={(e) => setFormData({ ...formData, due_date: e.target.value || null })}
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select
                      className="form-select"
                      value={formData.status}
                      onChange={(e) => setFormData({ ...formData, status: e.target.value as Status })}
                    >
                      {STATUS_OPTIONS.map(s => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <button type="submit" className="btn btn-primary">
                  {editingTask ? 'Update Task' : 'Create Task'}
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">
          {toast}
        </div>
      )}
    </div>
  );
}