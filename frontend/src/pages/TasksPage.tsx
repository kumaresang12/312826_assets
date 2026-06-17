import { useEffect, useState, useCallback } from 'react';
import { get_tasks, get_task_stats, get_categories, create_task, update_task, delete_task, toggle_task_completion } from '../api-client';
import type { TaskResponse, TaskCreate, TaskUpdate, TaskStats, TaskListParams, CategoryResponse } from '../types';
import { PRIORITY_OPTIONS } from '../types';
export default function TasksPage() {
  const [tasks, setTasks] = useState<TaskResponse[]>([]);
  const [stats, setStats] = useState<TaskStats | null>(null);
  const [categories, setCategories] = useState<CategoryResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<TaskListParams>({});
  const [searchInput, setSearchInput] = useState('');
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskResponse | null>(null);
  const [form, setForm] = useState<TaskCreate>({ text: '', priority: 'medium' });
  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };
  const loadData = useCallback(async (params: TaskListParams) => {
    try {
      setLoading(true);
      const [tasksData, statsData, categoriesData] = await Promise.all([
        get_tasks(params),
        get_task_stats(),
        get_categories()
      ]);
      setTasks(tasksData);
      setStats(statsData);
      setCategories(categoriesData);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    loadData(filters);
  }, [filters, loadData]);
  const handleSearchChange = (value: string) => {
    setSearchInput(value);
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setFilters(prev => ({ ...prev, search: value || undefined }));
    }, 300);
    setDebounceTimer(timer);
  };
  const handleCompletedFilter = (value: string) => {
    setFilters(prev => ({
      ...prev,
      completed: value === 'all' ? undefined : value === 'completed'
    }));
  };
  const handleCategoryFilter = (value: string) => {
    setFilters(prev => ({ ...prev, category_id: value || undefined }));
  };
  const handlePriorityFilter = (value: string) => {
    setFilters(prev => ({
      ...prev,
      priority: value === 'all' ? undefined : value as 'low' | 'medium' | 'high'
    }));
  };
  const handleToggle = async (task: TaskResponse) => {
    try {
      const updated = await toggle_task_completion(task.id);
      setTasks(prev => prev.map(t => t.id === updated.id ? updated : t));
      const newStats = await get_task_stats();
      setStats(newStats);
    } catch (e) {
      showToast((e as Error).message);
    }
  };
  const handleDelete = async (id: string) => {
    try {
      await delete_task(id);
      setTasks(prev => prev.filter(t => t.id !== id));
      const newStats = await get_task_stats();
      setStats(newStats);
      showToast('Task deleted');
    } catch (e) {
      showToast((e as Error).message);
    }
  };
  const openCreateModal = () => {
    setEditingTask(null);
    setForm({ text: '', priority: 'medium', category_id: null, due_date: null });
    setShowModal(true);
  };
  const openEditModal = (task: TaskResponse) => {
    setEditingTask(task);
    setForm({
      text: task.text,
      priority: task.priority,
      category_id: task.category_id,
      due_date: task.due_date
    });
    setShowModal(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingTask) {
        const updateData: TaskUpdate = {
          text: form.text,
          priority: form.priority,
          category_id: form.category_id,
          due_date: form.due_date
        };
        const updated = await update_task(editingTask.id, updateData);
        setTasks(prev => prev.map(t => t.id === updated.id ? updated : t));
        showToast('Task updated');
      } else {
        const created = await create_task(form);
        setTasks(prev => [created, ...prev]);
        const newStats = await get_task_stats();
        setStats(newStats);
        showToast('Task created');
      }
      setShowModal(false);
    } catch (e) {
      showToast((e as Error).message);
    }
  };
  const handleStatClick = (type: string) => {
    if (type === 'pending') {
      setFilters(prev => ({ ...prev, completed: false }));
    } else if (type === 'completed') {
      setFilters(prev => ({ ...prev, completed: true }));
    } else {
      setFilters({});
    }
  };
  if (loading && tasks.length === 0) {
    return (
      <div className="loading">
        <div className="spinner"></div>
        <p>Loading tasks...</p>
      </div>
    );
  }
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Tasks</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Add Task</button>
      </div>
      {stats && (
        <div className="stats-grid">
          <div className="stat-card" onClick={() => handleStatClick('all')}>
            <div className="stat-label">Total</div>
            <div className="stat-value">{stats.total_tasks}</div>
          </div>
          <div className="stat-card" onClick={() => handleStatClick('completed')}>
            <div className="stat-label">Completed</div>
            <div className="stat-value success">{stats.completed_tasks}</div>
          </div>
          <div className="stat-card" onClick={() => handleStatClick('pending')}>
            <div className="stat-label">Pending</div>
            <div className="stat-value warning">{stats.pending_tasks}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Overdue</div>
            <div className="stat-value danger">{stats.overdue_tasks}</div>
          </div>
        </div>
      )}
      <div className="filters-bar">
        <input
          type="text"
          className="filter-input search-input"
          placeholder="Search tasks..."
          value={searchInput}
          onChange={e => handleSearchChange(e.target.value)}
        />
        <select
          className="filter-select"
          value={filters.completed === undefined ? 'all' : filters.completed ? 'completed' : 'pending'}
          onChange={e => handleCompletedFilter(e.target.value)}
        >
          <option value="all">All Status</option>
          <option value="completed">Completed</option>
          <option value="pending">Pending</option>
        </select>
        <select
          className="filter-select"
          value={filters.category_id || ''}
          onChange={e => handleCategoryFilter(e.target.value)}
        >
          <option value="">All Categories</option>
          {categories.map(cat => (
            <option key={cat.id} value={cat.id}>{cat.name}</option>
          ))}
        </select>
        <select
          className="filter-select"
          value={filters.priority || 'all'}
          onChange={e => handlePriorityFilter(e.target.value)}
        >
          <option value="all">All Priorities</option>
          {PRIORITY_OPTIONS.map(p => (
            <option key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</option>
          ))}
        </select>
      </div>
      {error && <div className="empty-state"><p>Error: {error}</p></div>}
      {!error && tasks.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">📝</div>
          <div className="empty-title">No tasks yet</div>
          <p>Add your first task to get started!</p>
        </div>
      ) : (
        <div className="card">
          <table className="data-table">
            <thead>
              <tr>
                <th style={{ width: 40 }}></th>
                <th>Task</th>
                <th>Category</th>
                <th>Priority</th>
                <th>Due Date</th>
                <th style={{ width: 100 }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {tasks.map(task => (
                <tr key={task.id} className={task.completed ? 'task-row completed' : 'task-row'}>
                  <td>
                    <input
                      type="checkbox"
                      className="checkbox"
                      checked={task.completed}
                      onChange={() => handleToggle(task)}
                    />
                  </td>
                  <td>
                    <span className={`task-text ${task.completed ? 'completed' : ''}`}>
                      {task.text}
                    </span>
                  </td>
                  <td>
                    {task.category_name && (
                      <span
                        className="pill category-pill"
                        style={{ backgroundColor: task.category_color || '#6B7280' }}
                      >
                        {task.category_name}
                      </span>
                    )}
                  </td>
                  <td>
                    <span className={`pill pill-${task.priority}`}>
                      {task.priority.charAt(0).toUpperCase() + task.priority.slice(1)}
                    </span>
                  </td>
                  <td>
                    {task.due_date && (
                      <span className={`due-date ${task.is_overdue ? 'overdue' : ''}`}>
                        {new Date(task.due_date).toLocaleDateString()}
                      </span>
                    )}
                  </td>
                  <td>
                    <div className="actions-cell">
                      <button className="btn-icon" onClick={() => openEditModal(task)} title="Edit">
                        ✏️
                      </button>
                      <button className="btn-icon danger" onClick={() => handleDelete(task.id)} title="Delete">
                        🗑️
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingTask ? 'Edit Task' : 'New Task'}</h2>
              <button className="btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label">Task *</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.text}
                  onChange={e => setForm(prev => ({ ...prev, text: e.target.value }))}
                  maxLength={200}
                  required
                  placeholder="What needs to be done?"
                />
              </div>
              <div className="form-group">
                <label className="form-label">Category</label>
                <select
                  className="form-select"
                  value={form.category_id || ''}
                  onChange={e => setForm(prev => ({ ...prev, category_id: e.target.value || null }))}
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
                  value={form.priority || 'medium'}
                  onChange={e => setForm(prev => ({ ...prev, priority: e.target.value as 'low' | 'medium' | 'high' }))}
                >
                  {PRIORITY_OPTIONS.map(p => (
                    <option key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Due Date</label>
                <input
                  type="date"
                  className="form-input"
                  value={form.due_date || ''}
                  onChange={e => setForm(prev => ({ ...prev, due_date: e.target.value || null }))}
                />
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingTask ? 'Save Changes' : 'Create Task'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}