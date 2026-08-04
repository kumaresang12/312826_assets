import React, { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { get_tasks, create_task, update_task, delete_task, toggle_task_completion, get_categories } from '../api-client';
import type { TaskResponse, TaskRequest, TaskListParams, CategoryResponse, Priority } from '../types';
import { PRIORITY_OPTIONS, TASK_STATUS_OPTIONS } from '../types';

export default function TasksPage() {
  const [tasks, setTasks] = useState<TaskResponse[]>([]);
  const [categories, setCategories] = useState<CategoryResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskResponse | null>(null);
  const [form, setForm] = useState<TaskRequest>({ title: '', priority: 'medium' });
  const [filters, setFilters] = useState<TaskListParams>({});
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [toggling, setToggling] = useState<string | null>(null);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    loadTasks();
    loadCategories();
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadTasks = async () => {
    try {
      setLoading(true);
      const data = await get_tasks(filters);
      setTasks(data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadCategories = async () => {
    try {
      const data = await get_categories();
      setCategories(data);
    } catch (err) {
      console.error('Failed to load categories:', err);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editingTask) {
        const updated = await update_task(editingTask.id, form);
        setTasks(tasks.map(t => t.id === updated.id ? updated : t));
        setToast('Task updated successfully');
      } else {
        const newTask = await create_task(form);
        setTasks([newTask, ...tasks]);
        setToast('Task created successfully');
      }
      setShowModal(false);
      setEditingTask(null);
      setForm({ title: '', priority: 'medium' });
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (task: TaskResponse) => {
    setEditingTask(task);
    setForm({
      title: task.title,
      description: task.description,
      priority: task.priority,
      due_date: task.due_date,
      category_id: task.category_id
    });
    setShowModal(true);
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this task?')) return;
    try {
      await delete_task(id);
      setTasks(tasks.filter(t => t.id !== id));
      setToast('Task deleted successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleToggleComplete = async (id: string) => {
    setToggling(id);
    try {
      const updated = await toggle_task_completion(id);
      setTasks(tasks.map(t => t.id === updated.id ? updated : t));
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setToggling(null);
    }
  };

  const handleSearchChange = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    setSearchDebounce(setTimeout(() => {
      setFilters({ ...filters, search: value || undefined });
    }, 300));
  };

  const columns: Column<TaskResponse>[] = [
    {
      key: 'completed',
      header: 'Done',
      render: (_, row) => (
        <input
          type="checkbox"
          className="checkbox-input"
          checked={row.completed}
          disabled={toggling === row.id}
          onChange={() => handleToggleComplete(row.id)}
        />
      )
    },
    {
      key: 'title',
      header: 'Title',
      render: (value, row) => (
        <span className={row.completed ? 'task-completed' : ''}>{String(value)}</span>
      )
    },
    {
      key: 'category_name',
      header: 'Category',
      render: (value, row) => {
        if (!value) return '-';
        const category = categories.find(c => c.id === row.category_id);
        const color = category?.color || '#6b7280';
        return (
          <span className="category-badge" style={{ backgroundColor: color }}>
            {String(value)}
          </span>
        );
      }
    },
    {
      key: 'priority',
      header: 'Priority',
      render: (value) => (
        <span className={`priority-pill priority-${value}`}>
          {String(value)}
        </span>
      )
    },
    {
      key: 'due_date',
      header: 'Due Date',
      render: (value) => value ? new Date(String(value)).toLocaleDateString() : '-'
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button
            className="btn btn-secondary btn-icon"
            onClick={() => handleEdit(row)}
            title="Edit"
          >
            ✏️
          </button>
          <button
            className="btn btn-danger btn-icon"
            onClick={() => handleDelete(row.id)}
            title="Delete"
          >
            🗑️
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Tasks</h1>
        <p className="page-subtitle">Manage your tasks and stay organized</p>
      </div>

      <div className="page-actions">
        <div className="filters">
          <div className="filter-group">
            <label className="filter-label">Status</label>
            <select
              className="filter-select"
              value={filters.status || 'all'}
              onChange={(e) => setFilters({ ...filters, status: e.target.value === 'all' ? undefined : e.target.value as any })}
            >
              <option value="all">All</option>
              {TASK_STATUS_OPTIONS.filter(s => s !== 'all').map(status => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </div>
          <div className="filter-group">
            <label className="filter-label">Priority</label>
            <select
              className="filter-select"
              value={filters.priority || ''}
              onChange={(e) => setFilters({ ...filters, priority: e.target.value || undefined as any })}
            >
              <option value="">All</option>
              {PRIORITY_OPTIONS.map(priority => (
                <option key={priority} value={priority}>{priority}</option>
              ))}
            </select>
          </div>
          <div className="filter-group">
            <label className="filter-label">Category</label>
            <select
              className="filter-select"
              value={filters.category_id || ''}
              onChange={(e) => setFilters({ ...filters, category_id: e.target.value || undefined })}
            >
              <option value="">All Categories</option>
              {categories.map(category => (
                <option key={category.id} value={category.id}>{category.name}</option>
              ))}
            </select>
          </div>
          <div className="filter-group">
            <label className="filter-label">Search</label>
            <input
              type="text"
              className="filter-input"
              placeholder="Search tasks..."
              onChange={(e) => handleSearchChange(e.target.value)}
            />
          </div>
        </div>
        <button
          className="btn btn-primary"
          onClick={() => {
            setEditingTask(null);
            setForm({ title: '', priority: 'medium' });
            setShowModal(true);
          }}
        >
          Add Task
        </button>
      </div>

      {error && <div className="error-message">{error}</div>}

      <div className="card">
        <DataTable
          data={tasks}
          columns={columns}
          loading={loading}
          emptyMessage="No tasks found. Create your first task to get started!"
        />
      </div>

      {showModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">
                {editingTask ? 'Edit Task' : 'Create Task'}
              </h2>
              <button
                className="modal-close"
                onClick={() => setShowModal(false)}
              >
                ×
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label">Title *</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-textarea"
                  value={form.description || ''}
                  onChange={(e) => setForm({ ...form, description: e.target.value || null })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Priority</label>
                <select
                  className="form-select"
                  value={form.priority}
                  onChange={(e) => setForm({ ...form, priority: e.target.value as Priority })}
                >
                  {PRIORITY_OPTIONS.map(priority => (
                    <option key={priority} value={priority}>{priority}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Due Date</label>
                <input
                  type="date"
                  className="form-input"
                  value={form.due_date || ''}
                  onChange={(e) => setForm({ ...form, due_date: e.target.value || null })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Category</label>
                <select
                  className="form-select"
                  value={form.category_id || ''}
                  onChange={(e) => setForm({ ...form, category_id: e.target.value || null })}
                >
                  <option value="">No Category</option>
                  {categories.map(category => (
                    <option key={category.id} value={category.id}>{category.name}</option>
                  ))}
                </select>
              </div>
              <div className="form-actions">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowModal(false)}
                  disabled={submitting}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={submitting}
                >
                  {submitting ? 'Saving...' : editingTask ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">{toast}</div>
      )}
    </div>
  );
}