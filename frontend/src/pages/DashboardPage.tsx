import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_task_stats, get_tasks, create_task, get_categories, toggle_task_completion } from '../api-client';
import type { TaskStatsResponse, TaskResponse, TaskCreateRequest, CategoryResponse, Priority } from '../types';
import { PRIORITY_OPTIONS } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<TaskStatsResponse | null>(null);
  const [recentTasks, setRecentTasks] = useState<TaskResponse[]>([]);
  const [categories, setCategories] = useState<CategoryResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState<TaskCreateRequest>({ title: '', priority: 'medium' });
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    loadData();
  }, []);
  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [statsData, tasksData, categoriesData] = await Promise.all([
        get_task_stats(),
        get_tasks({ status: 'active', limit: 5 }),
        get_categories()
      ]);
      setStats(statsData);
      setRecentTasks(tasksData.items);
      setCategories(categoriesData);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title.trim()) return;
    setSaving(true);
    try {
      await create_task(formData);
      setShowModal(false);
      setFormData({ title: '', priority: 'medium' });
      navigate('/tasks');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleToggleComplete = async (task: TaskResponse) => {
    try {
      const updated = await toggle_task_completion(task.id, !task.completed);
      setRecentTasks(prev => prev.map(t => t.id === updated.id ? updated : t));
      const newStats = await get_task_stats();
      setStats(newStats);
    } catch (e) {
      setError((e as Error).message);
    }
  };
  const getTodayISO = () => {
    const today = new Date();
    return today.toISOString().split('T')[0];
  };
  if (loading) {
    return <div className="loading"><div className="spinner"></div>Loading dashboard...</div>;
  }
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
          </svg>
          Add Task
        </button>
      </div>
      {error && <div className="error-message">{error}</div>}
      {stats && (
        <div className="stats-grid">
          <div className="stat-card" onClick={() => navigate('/tasks')}>
            <div className="stat-label">Total Tasks</div>
            <div className="stat-value">{stats.total_tasks}</div>
          </div>
          <div className="stat-card" onClick={() => navigate('/tasks?status=active')}>
            <div className="stat-label">Active Tasks</div>
            <div className="stat-value">{stats.active_tasks}</div>
          </div>
          <div className="stat-card success" onClick={() => navigate('/tasks?status=completed')}>
            <div className="stat-label">Completed</div>
            <div className="stat-value">{stats.completed_tasks}</div>
          </div>
          <div className="stat-card danger" onClick={() => navigate(`/tasks?status=active&due_date_to=${getTodayISO()}`)}>
            <div className="stat-label">Overdue</div>
            <div className="stat-value">{stats.overdue_tasks}</div>
          </div>
          <div className="stat-card warning" onClick={() => navigate('/tasks')}>
            <div className="stat-label">Due Today</div>
            <div className="stat-value">{stats.tasks_due_today}</div>
          </div>
          <div className="stat-card" onClick={() => navigate('/tasks')}>
            <div className="stat-label">Due This Week</div>
            <div className="stat-value">{stats.tasks_due_this_week}</div>
          </div>
        </div>
      )}
      {stats && (
        <div className="card" style={{ marginBottom: '1.5rem' }}>
          <div className="card-header">Tasks by Priority</div>
          <div className="card-body" style={{ display: 'flex', gap: '2rem' }}>
            <div><span className="pill pill-low">Low</span> <strong>{stats.by_priority.low}</strong></div>
            <div><span className="pill pill-medium">Medium</span> <strong>{stats.by_priority.medium}</strong></div>
            <div><span className="pill pill-high">High</span> <strong>{stats.by_priority.high}</strong></div>
          </div>
        </div>
      )}
      <div className="card recent-tasks">
        <div className="card-header">Recent Active Tasks</div>
        <div className="card-body" style={{ padding: 0 }}>
          {recentTasks.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-title">No active tasks</div>
              <div className="empty-state-text">Create your first task to get started</div>
              <button className="btn btn-primary" onClick={() => setShowModal(true)}>Add Task</button>
            </div>
          ) : (
            recentTasks.map(task => (
              <div key={task.id} className="recent-task-item" onClick={() => navigate('/tasks')}>
                <input
                  type="checkbox"
                  className="checkbox"
                  checked={task.completed}
                  onClick={e => e.stopPropagation()}
                  onChange={() => handleToggleComplete(task)}
                />
                <span className="task-title">{task.title}</span>
                {task.category && (
                  <span className="category-pill" style={{ backgroundColor: task.category.color }}>
                    {task.category.name}
                  </span>
                )}
                <span className={`pill pill-${task.priority}`}>{task.priority}</span>
              </div>
            ))
          )}
        </div>
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create Task</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={handleCreateTask}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Title <span className="required">*</span></label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.title}
                    onChange={e => setFormData({ ...formData, title: e.target.value })}
                    required
                    autoFocus
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-textarea"
                    value={formData.description || ''}
                    onChange={e => setFormData({ ...formData, description: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Priority</label>
                  <select
                    className="form-select"
                    value={formData.priority}
                    onChange={e => setFormData({ ...formData, priority: e.target.value as Priority })}
                  >
                    {PRIORITY_OPTIONS.map(p => (
                      <option key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Due Date</label>
                  <input
                    type="datetime-local"
                    className="form-input"
                    value={formData.due_date ? formData.due_date.slice(0, 16) : ''}
                    onChange={e => setFormData({ ...formData, due_date: e.target.value ? new Date(e.target.value).toISOString() : null })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Category</label>
                  <select
                    className="form-select"
                    value={formData.category_id || ''}
                    onChange={e => setFormData({ ...formData, category_id: e.target.value || null })}
                  >
                    <option value="">No Category</option>
                    {categories.map(c => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Creating...' : 'Create Task'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}