import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStats, Task } from '../types';
function formatDate(dateStr: string): string {
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}
function getStatusPillClass(status: string): string {
  switch (status) {
    case 'todo': return 'pill pill-gray';
    case 'in_progress': return 'pill pill-blue';
    case 'review': return 'pill pill-yellow';
    case 'done': return 'pill pill-green';
    default: return 'pill pill-gray';
  }
}
function getPriorityPillClass(priority: string): string {
  switch (priority) {
    case 'low': return 'pill pill-gray';
    case 'medium': return 'pill pill-blue';
    case 'high': return 'pill pill-orange';
    case 'urgent': return 'pill pill-red';
    default: return 'pill pill-gray';
  }
}
export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const loadStats = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await get_dashboard_stats();
      setStats(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadStats();
  }, []);
  if (loading) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Dashboard</h1>
        </div>
        <div className="stats-grid">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="stat-card">
              <div className="loading-skeleton" style={{ height: 20, width: '60%', marginBottom: 8 }} />
              <div className="loading-skeleton" style={{ height: 40, width: '40%' }} />
            </div>
          ))}
        </div>
      </div>
    );
  }
  if (error) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Dashboard</h1>
        </div>
        <div className="card">
          <div className="card-body">
            <p style={{ color: 'var(--danger)' }}>Error: {error}</p>
            <button className="btn btn-primary" onClick={loadStats}>Retry</button>
          </div>
        </div>
      </div>
    );
  }
  if (!stats) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <button className="refresh-btn" onClick={loadStats} title="Refresh">
          🔄
        </button>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/tasks')}>
          <div className="stat-label">Total Tasks</div>
          <div className="stat-value">{stats.total_tasks}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/projects')}>
          <div className="stat-label">Total Projects</div>
          <div className="stat-value">{stats.total_projects}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/tasks')}>
          <div className="stat-label">Overdue Tasks</div>
          <div className={`stat-value ${stats.overdue_tasks > 0 ? 'danger' : ''}`}>
            {stats.overdue_tasks}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Completed</div>
          <div className="stat-value">{stats.tasks_by_status.done}</div>
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Tasks by Status</h3>
          </div>
          <div className="card-body">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="pill pill-gray">Todo</span>
                <span style={{ fontWeight: 600 }}>{stats.tasks_by_status.todo}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="pill pill-blue">In Progress</span>
                <span style={{ fontWeight: 600 }}>{stats.tasks_by_status.in_progress}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="pill pill-yellow">Review</span>
                <span style={{ fontWeight: 600 }}>{stats.tasks_by_status.review}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="pill pill-green">Done</span>
                <span style={{ fontWeight: 600 }}>{stats.tasks_by_status.done}</span>
              </div>
            </div>
          </div>
        </div>
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Tasks by Priority</h3>
          </div>
          <div className="card-body">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="pill pill-gray">Low</span>
                <span style={{ fontWeight: 600 }}>{stats.tasks_by_priority.low}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="pill pill-blue">Medium</span>
                <span style={{ fontWeight: 600 }}>{stats.tasks_by_priority.medium}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="pill pill-orange">High</span>
                <span style={{ fontWeight: 600 }}>{stats.tasks_by_priority.high}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="pill pill-red">Urgent</span>
                <span style={{ fontWeight: 600 }}>{stats.tasks_by_priority.urgent}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="card" style={{ marginTop: '1.5rem' }}>
        <div className="card-header">
          <h3 className="card-title">Recent Tasks</h3>
        </div>
        <div className="card-body" style={{ padding: 0 }}>
          {stats.recent_tasks.length === 0 ? (
            <div className="empty-state">
              <div className="empty-text">No recent tasks</div>
            </div>
          ) : (
            <ul className="recent-list" style={{ padding: '0.5rem 1.5rem' }}>
              {stats.recent_tasks.map((task: Task) => (
                <li
                  key={task.id}
                  className="recent-item"
                  onClick={() => navigate(`/tasks/${task.id}`)}
                >
                  <div>
                    <div className="recent-title">{task.title}</div>
                    <div className="recent-meta">
                      <span className={getStatusPillClass(task.status)}>{task.status.replace('_', ' ')}</span>
                      <span className={getPriorityPillClass(task.priority)}>{task.priority}</span>
                      {task.is_overdue && <span className="overdue-badge">Overdue</span>}
                    </div>
                  </div>
                  <div style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>
                    {formatDate(task.created_at)}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}