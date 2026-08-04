import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { TaskResponse, TaskRequest, TaskListParams, CategoryResponse, PRIORITY_OPTIONS, STATUS_OPTIONS } from '../types';
import { get_tasks, create_task, update_task, delete_task, complete_task, get_categories } from '../api-client';

export default function TasksPage() {
  const [tasks, setTasks] = useState<TaskResponse[]>([]);
  const [categories, setCategories] = useState<CategoryResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<TaskListParams>({});
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskResponse | null>(null);
  const [createForm, setCreateForm] = useState<TaskRequest>({
    title: '',
    description: null,
    due_date: null,
    priority: 'medium',
    category_id: null,
  });
  const [editForm, setEditForm] = useState<TaskRequest | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [completingTask, setCompletingTask] = useState<string | null>(null);

  const loadTasks = async (params: TaskListParams = {}) => {
    try {
      setLoading(true);
      const response = await get_tasks(params);
      setTasks(response.data);
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadCategories = async () => {
    try {
      const response = await get_categories();
      setCategories(response);
    } catch (err) {
      console.error('Failed to load categories:', err);
    }
  };

  useEffect(() => {
    loadTasks(filters);
  }, [filters]);

  useEffect(() => {
    loadCategories();
  }, []);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleFilterChange = (key: keyof TaskListParams, value: string) => {
    setFilters(prev => ({
      ...prev,
      [key]: value === '' || value === 'all' ? undefined : value,
    }));
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const newTask = await create_task(createForm);
      setTasks(prev => [newTask, ...prev]);
      setShowCreateModal(false);
      setCreateForm({
        title: '',
        description: null,
        due_date: null,
        priority: 'medium',
        category_id: null,
      });
      setToast('Task created successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTask || !editForm) return;
    try {
      const updatedTask = await update_task(editingTask.id, editForm);
      setTasks(prev => prev.map(task => task.id === updatedTask.id ? updatedTask : task));
      setShowEditModal(false);
      setEditingTask(null);
      setEditForm(null);
      setToast('Task updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this task?')) return;
    try {
      await delete_task(id);
      setTasks(prev => prev.filter(task => task.id !== id));
      setToast('Task deleted successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleComplete = async (task: TaskResponse) => {
    if (task.status !== 'pending') return;
    setCompletingTask(task.id);
    try {
      const updatedTask = await complete_task(task.id);
      setTasks(prev => prev.map(t => t.id === task.id ? updatedTask : t));
      setToast('Task marked as completed');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setCompletingTask(null);
    }
  };

  const handleEdit = (task: TaskResponse) => {
    setEditingTask(task);
    setEditForm({
      title: task.title,
      description: task.description,
      due_date: task.due_date,
      priority: task.priority,
      category_id: task.category_id,
    });
    setShowEditModal(true);
  };

  const formatDate = (dateString: string | null) => {
    if (!dateString) return '';
    return new Date(dateString).toLocaleDateString();
  };

  const formatDateTime = (dateString: string | null) => {
    if (!dateString) return '';
    return dateString.slice(0, 16);
  };

  const columns: Column<TaskResponse>[] = [
    {
      key: 'status',
      header: 'Status',
      render: (_, row) => (
        <span
          className={`pill pill-${row.status} ${row.status === 'pending' ? 'cursor-pointer' : ''}`}
          onClick={() => handleComplete(row)}
          style={{ opacity: completingTask === row.id ? 0.5 : 1 }}
        >
          {completingTask === row.id ? 'Updating...' : row.status}
        </span>
      ),
    },
    {
      key: 'title',
      header: 'Title',
      render: (value) => <span>{String(value)}</span>,
    },
    {
      key: 'category_name',
      header: 'Category',
      render: (_, row) => (
        row.category_name ? (
          <span className="category-badge">
            {categories.find(c => c.id === row.category_id) && (
              <span
                className="color-swatch"
                style={{ backgroundColor: categories.find(c => c.id === row.category_id)?.color }}
              />
            )}
            {row.category_name}
          </span>
        ) : (
          <span className="text-gray-400">No category</span>
        )
      ),
    },
    {
      key: 'priority',
      header: 'Priority',
      render: (value) => <span className={`pill pill-${value}`}>{String(value)}</span>,
    },
    {
      key: 'due_date',
      header: 'Due Date',
      render: (_, row) => (
        <span className={row.is_overdue ? 'overdue' : ''}>
          {row.is_overdue && '⚠️ '}
          {formatDate(row.due_date)}
        </span>
      ),
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => formatDate(String(value)),
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="action-buttons">
          <button className="action-btn" onClick={() => handleEdit(row)} title="Edit">
            ✏️
          </button>
          <button className="action-btn" onClick={() => handleDelete(row.id)} title="Delete">
            🗑️
          </button>
        </div>
      ),
    },
  ];

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner" />
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Tasks</h1>
        <button
          className="btn btn-primary"
          onClick={() => setShowCreateModal(true)}
        >
          + Add Task
        </button>
      </div>

      <div className="filters">
        <input
          type="text"
          placeholder="Search tasks..."
          className="filter-input"
          value={filters.search || ''}
          onChange={(e) => handleFilterChange('search', e.target.value)}
        />
        <select
          className="filter-select"
          value={filters.status || 'all'}
          onChange={(e) => handleFilterChange('status', e.target.value)}
        >
          <option value="all">All Status</option>
          {STATUS_OPTIONS.map(status => (
            <option key={status} value={status}>{status}</option>
          ))}
        </select>
        <select
          className="filter-select"
          value={filters.category_id || 'all'}
          onChange={(e) => handleFilterChange('category_id', e.target.value)}
        >
          <option value="all">All Categories</option>
          {categories.map(category => (
            <option key={category.id} value={category.id}>{category.name}</option>
          ))}
        </select>
        <select
          className="filter-select"
          value={filters.priority || 'all'}
          onChange={(e) => handleFilterChange('priority', e.target.value)}
        >
          <option value="all">All Priorities</option>
          {PRIORITY_OPTIONS.map(priority => (
            <option key={priority} value={priority}>{priority}</option>
          ))}
        </select>
      </div>

      {error && <div className="error">{error}</div>}

      {tasks.length === 0 ? (
        <div className="table-container">
          <div className="empty-state">
            <div className="empty-state-title">No tasks found</div>
            <button
              className="btn btn-primary"
              onClick={() => setShowCreateModal(true)}
            >
              Create your first task
            </button>
          </div>
        </div>
      ) : (
        <DataTable data={tasks} columns={columns} />
      )}

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create Task</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <form className="modal-body" onSubmit={handleCreateSubmit}>
              <div className="form-group">
                <label className="form-label">Title *</label>
                <input
                  type="text"
                  className="form-input"
                  value={createForm.title}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, title: e.target.value }))}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-textarea"
                  value={createForm.description || ''}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, description: e.target.value || null }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Due Date</label>
                <input
                  type="datetime-local"
                  className="form-input"
                  value={formatDateTime(createForm.due_date)}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, due_date: e.target.value || null }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Priority</label>
                <select
                  className="form-select"
                  value={createForm.priority}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, priority: e.target.value as any }))}
                >
                  {PRIORITY_OPTIONS.map(priority => (
                    <option key={priority} value={priority}>{priority}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Category</label>
                <select
                  className="form-select"
                  value={createForm.category_id || ''}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, category_id: e.target.value || null }))}
                >
                  <option value="">No category</option>
                  {categories.map(category => (
                    <option key={category.id} value={category.id}>{category.name}</option>
                  ))}
                </select>
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create Task
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && editForm && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Task</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form className="modal-body" onSubmit={handleEditSubmit}>
              <div className="form-group">
                <label className="form-label">Title *</label>
                <input
                  type="text"
                  className="form-input"
                  value={editForm.title}
                  onChange={(e) => setEditForm(prev => prev ? ({ ...prev, title: e.target.value }) : null)}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-textarea"
                  value={editForm.description || ''}
                  onChange={(e) => setEditForm(prev => prev ? ({ ...prev, description: e.target.value || null }) : null)}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Due Date</label>
                <input
                  type="datetime-local"
                  className="form-input"
                  value={formatDateTime(editForm.due_date)}
                  onChange={(e) => setEditForm(prev => prev ? ({ ...prev, due_date: e.target.value || null }) : null)}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Priority</label>
                <select
                  className="form-select"
                  value={editForm.priority}
                  onChange={(e) => setEditForm(prev => prev ? ({ ...prev, priority: e.target.value as any }) : null)}
                >
                  {PRIORITY_OPTIONS.map(priority => (
                    <option key={priority} value={priority}>{priority}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Category</label>
                <select
                  className="form-select"
                  value={editForm.category_id || ''}
                  onChange={(e) => setEditForm(prev => prev ? ({ ...prev, category_id: e.target.value || null }) : null)}
                >
                  <option value="">No category</option>
                  {categories.map(category => (
                    <option key={category.id} value={category.id}>{category.name}</option>
                  ))}
                </select>
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update Task
                </button>
              </div>
            </form>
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