import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats, get_recent_tasks } from '../api-client';
import type { DashboardStats, Task } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [recentTasks, setRecentTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const [statsData, tasksData] = await Promise.all([
          get_dashboard_stats(),
          get_recent_tasks(5),
        ]);
        setStats(statsData);
        setRecentTasks(tasksData);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);
  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="empty-state"><div className="empty-state-text">Error: {error}</div></div>;
  if (!stats) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
      </div>
      <div className="stats-grid">
        <div className="card stat-card" onClick={() => navigate('/projects')}>
          <div className="stat-label">Total Projects</div>
          <div className="stat-value">{stats.total_projects}</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/projects?status=active')}>
          <div className="stat-label">Active Projects</div>
          <div className="stat-value">{stats.active_projects}</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/tasks')}>
          <div className="stat-label">Total Tasks</div>
          <div className="stat-value">{stats.total_tasks}</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/tasks')}>
          <div className="stat-label">Overdue Tasks</div>
          <div className={`stat-value ${stats.overdue_tasks > 0 ? 'danger' : ''}`}>{stats.overdue_tasks}</div>
        </div>
      </div>
      <div className="stats-grid">
        <div className="card" style={{ padding: '1.25rem' }}>
          <div className="stat-label" style={{ marginBottom: '0.75rem' }}>Tasks by Status</div>
          <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
            <div><span className="pill pill-todo">Todo</span> {stats.tasks_by_status.todo}</div>
            <div><span className="pill pill-in_progress">In Progress</span> {stats.tasks_by_status.in_progress}</div>
            <div><span className="pill pill-review">Review</span> {stats.tasks_by_status.review}</div>
            <div><span className="pill pill-done">Done</span> {stats.tasks_by_status.done}</div>
          </div>
        </div>
        <div className="card" style={{ padding: '1.25rem' }}>
          <div className="stat-label" style={{ marginBottom: '0.75rem' }}>Tasks by Priority</div>
          <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
            <div><span className="pill pill-low">Low</span> {stats.tasks_by_priority.low}</div>
            <div><span className="pill pill-medium">Medium</span> {stats.tasks_by_priority.medium}</div>
            <div><span className="pill pill-high">High</span> {stats.tasks_by_priority.high}</div>
            <div><span className="pill pill-urgent">Urgent</span> {stats.tasks_by_priority.urgent}</div>
          </div>
        </div>
      </div>
      <div className="recent-tasks">
        <div className="recent-tasks-header">
          <h2 className="recent-tasks-title">Recent Tasks</h2>
          <button className="btn btn-secondary" onClick={() => navigate('/tasks')}>View All Tasks</button>
        </div>
        <div className="card">
          {recentTasks.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">📝</div>
              <div className="empty-state-text">No recent tasks</div>
            </div>
          ) : (
            recentTasks.map(task => (
              <div key={task.id} className="task-row" onClick={() => navigate('/tasks')}>
                <div className="task-info">
                  <div className="task-title">{task.title}</div>
                  <div className="task-meta">
                    {task.project_name}
                    {task.due_date && (
                      <span className={task.is_overdue ? 'overdue' : ''}>
                        {' • '}{task.is_overdue && <span className="overdue-icon">⚠️</span>}
                        Due {task.due_date}
                      </span>
                    )}
                  </div>
                </div>
                <div className="task-badges">
                  <span className={`pill pill-${task.status}`}>{task.status.replace('_', ' ')}</span>
                  <span className={`pill pill-${task.priority}`}>{task.priority}</span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}