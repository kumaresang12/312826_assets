import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStats, TaskResponse } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      try {
        const data = await get_dashboard_stats();
        setStats(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);
  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!stats) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/projects')}>
          <div className="stat-label">Total Projects</div>
          <div className="stat-value">{stats.total_projects}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/tasks')}>
          <div className="stat-label">Total Tasks</div>
          <div className="stat-value">{stats.total_tasks}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/tasks?status=todo')}>
          <div className="stat-label">Overdue Tasks</div>
          <div className="stat-value" style={{ color: stats.overdue_tasks > 0 ? 'var(--danger)' : 'inherit' }}>{stats.overdue_tasks}</div>
        </div>
      </div>
      <div className="stats-grid">
        <div className="card">
          <h3 className="section-title">Tasks by Status</h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div><span className="pill pill-todo">Todo</span> <strong>{stats.tasks_by_status.todo}</strong></div>
            <div><span className="pill pill-in_progress">In Progress</span> <strong>{stats.tasks_by_status.in_progress}</strong></div>
            <div><span className="pill pill-review">Review</span> <strong>{stats.tasks_by_status.review}</strong></div>
            <div><span className="pill pill-done">Done</span> <strong>{stats.tasks_by_status.done}</strong></div>
          </div>
        </div>
        <div className="card">
          <h3 className="section-title">Tasks by Priority</h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div><span className="pill pill-low">Low</span> <strong>{stats.tasks_by_priority.low}</strong></div>
            <div><span className="pill pill-medium">Medium</span> <strong>{stats.tasks_by_priority.medium}</strong></div>
            <div><span className="pill pill-high">High</span> <strong>{stats.tasks_by_priority.high}</strong></div>
            <div><span className="pill pill-urgent">Urgent</span> <strong>{stats.tasks_by_priority.urgent}</strong></div>
          </div>
        </div>
      </div>
      <div className="card" style={{ marginTop: '24px' }}>
        <h3 className="section-title">Recent Tasks</h3>
        {stats.recent_tasks.length === 0 ? (
          <p style={{ color: 'var(--text-muted)' }}>No recent tasks</p>
        ) : (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Project</th>
                  <th>Status</th>
                  <th>Priority</th>
                </tr>
              </thead>
              <tbody>
                {stats.recent_tasks.map((task: TaskResponse) => (
                  <tr key={task.id} onClick={() => navigate('/tasks')} style={{ cursor: 'pointer' }}>
                    <td>{task.title}</td>
                    <td>{task.project_name}</td>
                    <td><span className={`pill pill-${task.status}`}>{task.status.replace('_', ' ')}</span></td>
                    <td><span className={`pill pill-${task.priority}`}>{task.priority}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}