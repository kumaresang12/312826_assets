import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { TaskResponse, TaskRequest, CategoryResponse, TaskListParams, PRIORITY_OPTIONS, STATUS_OPTIONS } from '../types';
import { get_tasks, create_task, update_task, delete_task, toggle_task_completion, get_categories } from '../api-client';

export default function TasksPage() {
  const navigate = useNavigate();
  const [tasks, setTasks] = useState<TaskResponse[]>([]);
  const [categories, setCategories] = useState<CategoryResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskResponse | null>(null);
  const [form, setForm] = useState<TaskRequest>({
    title: '',
    description: '',
    priority: 'MEDIUM',
    due_date: '',
    category_id: '',
  });
  const [filters, setFilters] = useState<TaskListParams>({});
  const [submitting, setSubmitting] = useState(false);
  const [toggleLoading, setToggleLoading] = useState<string | null>(null);

  useEffect(() => {
    loadData();
    loadCategories();
  }, []);

  useEffect(() => {
    loadData();
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadData = async () => {
    try {
      setLoading(true);
      const data = await get_tasks(filters);
      setTasks(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadCategories = async () => {
    try {
      const data = await get_categories();
      setCategories(data);
    } catch (e) {
      console.error('Failed to load categories:', e);
    }
  };

  const handleCreate = () => {
    setEditingTask(null);
    setForm({
      title: '',
      description: '',
      priority: 'MEDIUM',
      due_date: '',
      category_id: '',
    });
    setShowModal(true);
  };

  const handleEdit = (task: TaskResponse) => {
    setEditingTask(task);
    setForm({
      title: task.title,
      description: task.description || '',
      priority: task.priority,
      due_date: task.due_date || '',
      category_id: task.category_id || '',
    });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return;

    try {
      setSubmitting(true);
      const taskData = {
        ...form,
        description: form.description || undefined,
        due_date: form.due_date || undefined,
        category_id: form.category_id || undefined,
      };

      if (editingTask) {
        await update_task(editingTask.id, taskData);
        setToast('Task updated successfully');
      } else {
        await create_task(taskData);
        setToast('Task created successfully');
      }

      setShowModal(false);
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (task: TaskResponse) => {
    if (!window.confirm('Are you sure you want to delete this task?')) return;

    try {
      await delete_task(task.id);
      setToast('Task deleted successfully');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleToggleComplete = async (task: TaskResponse) => {
    try {
      setToggleLoading(task.id);
      await toggle_task_completion(task.id);
      setToast(task.completed ? 'Task marked as pending' : 'Task marked as completed');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setToggleLoading(null);
    }
  };

  const handleViewDetails = (task: TaskResponse) => {
    navigate(`/tasks/${task.id}`);
  };

  const columns: Column<TaskResponse>[] = [
    {
      key: 'completed',
      header: '',
      render: (_, task) => (
        <input
          type="checkbox"
          className="checkbox"
          checked={task.completed}
          disabled={toggleLoading === task.id}
          onChange={() => handleToggleComplete(task)}
        />
      ),
    },
    { key: 'title', header: 'Title' },
    {
      key: 'category_name',
      header: 'Category',
      render: (_, task) => (
        task.category_name ? (
          <span
            className="category-badge"
            style={{
              backgroundColor: categories.find(c => c.id === task.category_id)?.color || '#6B7280'
            }}
          >
            {task.category_name}
          </span>
        ) : (
          <span className="category-badge" style={{ backgroundColor: '#6B7280' }}>
            No Category
          </span>
        )
      ),
    },
    {
      key: 'priority',
      header: 'Priority',
      render: (value) => (
        <span className={`priority-pill priority-${String(value).toLowerCase()}`}>
          {String(value)}
        </span>
      ),
    },
    { key: 'due_date', header: 'Due Date' },
    {
      key: 'completed',
      header: 'Status',
      render: (value) => (
        <span className={`status-badge status-${value ? 'completed' : 'pending'}`}>
          {value ? 'Completed' : 'Pending'}
        </span>
      ),
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, task) => (
        <div className="actions">
          <button
            className="btn btn-sm btn-primary"
            onClick={() => handleViewDetails(task)}
          >
            View Details
          </button>
          <button
            className="btn btn-sm btn-secondary"
            onClick={() => handleEdit(task)}
          >
            Edit
          </button>
          <button
            className="btn btn-sm btn-danger"
            onClick={() => handleDelete(task)}
          >
            Delete
          </button>
        </div>
      ),
    },
  ];

  if (loading) {
    return <div className="loading">Loading tasks...</div>;
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Tasks</h1>
        <button className="btn btn-primary" onClick={handleCreate}>
          Add Task
        </button>
      </div>

      {error && <div className="error">{error}</div>}

      <div className="card">
        <div className="filters">
          <div className="filter-group">
            <label className="filter-label">Status</label>
            <select
              className="form-select"
              value={filters.status || 'all'}
              onChange={(e) => setFilters({ ...filters, status: e.target.value as any })}
            >
              <option value="all">All</option>
              {STATUS_OPTIONS.filter(s => s !== 'all').map(status => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </div>
          <div className="filter-group">
            <label className="filter-label">Priority</label>
            <select
              className="form-select"
              value={filters.priority || ''}
              onChange={(e) => setFilters({ ...filters, priority: e.target.value as any || undefined })}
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
              className="form-select"
              value=""
              onChange={() => {}}
            >
              <option value="">All</option>
              {categories.map(category => (
                <option key={category.id} value={category.id}>{category.name}</option>
              ))}
            </select>
          </div>
        </div>

        <DataTable data={tasks} columns={columns} />
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">
                {editingTask ? 'Edit Task' : 'Create Task'}
              </h2>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Title</label>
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
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    rows={3}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Category</label>
                  <select
                    className="form-select"
                    value={form.category_id}
                    onChange={(e) => setForm({ ...form, category_id: e.target.value })}
                  >
                    <option value="">No Category</option>
                    {categories.map(category => (
                      <option key={category.id} value={category.id}>{category.name}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Priority</label>
                  <select
                    className="form-select"
                    value={form.priority}
                    onChange={(e) => setForm({ ...form, priority: e.target.value as any })}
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
                    value={form.due_date}
                    onChange={(e) => setForm({ ...form, due_date: e.target.value })}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowModal(false)}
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
        <div className={`toast ${toast.includes('successfully') ? 'success' : 'error'}`}>
          {toast}
        </div>
      )}
    </div>
  );
}