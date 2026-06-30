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
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="empty-state text-danger">{error}</div>;
  if (!stats) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
      </div>
      <div className="stats-grid">
        <div className="stat-card primary" onClick={() => navigate('/projects')}>
          <div className="stat-label">Total Projects</div>
          <div className="stat-value">{stats.total_projects}</div>
        </div>
        <div className="stat-card success" onClick={() => navigate('/projects?status=active')}>
          <div className="stat-label">Active Projects</div>
          <div className="stat-value">{stats.active_projects}</div>
        </div>
        <div className="stat-card info" onClick={() => navigate('/tasks')}>
          <div className="stat-label">Total Tasks</div>
          <div className="stat-value">{stats.total_tasks}</div>
        </div>
        <div className="stat-card warning" onClick={() => navigate('/tasks?status=todo')}>
          <div className="stat-label">Todo Tasks</div>
          <div className="stat-value">{stats.tasks_todo}</div>
        </div>
        <div className="stat-card info" onClick={() => navigate('/tasks?status=in_progress')}>
          <div className="stat-label">In Progress</div>
          <div className="stat-value">{stats.tasks_in_progress}</div>
        </div>
        <div className="stat-card success" onClick={() => navigate('/tasks?status=done')}>
          <div className="stat-label">Completed</div>
          <div className="stat-value">{stats.tasks_done}</div>
        </div>
        <div className="stat-card danger" onClick={() => navigate('/tasks')}>
          <div className="stat-label">Overdue</div>
          <div className="stat-value">{stats.overdue_tasks}</div>
        </div>
      </div>
      <div className="card">
        <h2 style={{ marginBottom: '1rem', fontSize: '1.125rem', fontWeight: 600 }}>Recent Tasks</h2>
        {recentTasks.length === 0 ? (
          <p style={{ color: 'var(--gray-500)' }}>No recent tasks</p>
        ) : (
          <div className="recent-tasks-list">
            {recentTasks.map((task) => (
              <div key={task.id} className="recent-task-item" onClick={() => navigate('/tasks')}>
                <span className="recent-task-title">{task.title}</span>
                <div className="recent-task-meta">
                  <span className={`pill pill-${task.status}`}>{task.status.replace('_', ' ')}</span>
                  <span className={`pill pill-${task.priority}`}>{task.priority}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}