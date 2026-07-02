import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStats } from '../types';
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
  if (loading) {
    return (
      <div>
        <h1 className="page-title" style={{ marginBottom: '1.5rem' }}>Dashboard</h1>
        <div className="stat-grid">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="card skeleton skeleton-stat" />
          ))}
        </div>
      </div>
    );
  }
  if (error) {
    return (
      <div>
        <h1 className="page-title" style={{ marginBottom: '1.5rem' }}>Dashboard</h1>
        <div className="error">{error}</div>
      </div>
    );
  }
  if (!stats) return null;
  return (
    <div>
      <h1 className="page-title" style={{ marginBottom: '1.5rem' }}>Dashboard</h1>
      <div className="stat-grid">
        <div className="card stat-card" onClick={() => navigate('/tasks')}>
          <div className="stat-value">{stats.total_tasks}</div>
          <div className="stat-label">Total Tasks</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/projects')}>
          <div className="stat-value">{stats.total_projects}</div>
          <div className="stat-label">Total Projects</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/tasks')}>
          <div className="stat-value" style={{ color: 'var(--color-danger)' }}>{stats.overdue_tasks}</div>
          <div className="stat-label">Overdue Tasks</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/tasks?status=completed')}>
          <div className="stat-value" style={{ color: 'var(--color-success)' }}>{stats.tasks_by_status.completed}</div>
          <div className="stat-label">Completed Tasks</div>
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1rem' }}>
        <div className="card" style={{ padding: '1.25rem' }}>
          <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '0.75rem' }}>Tasks by Status</h3>
          <div className="breakdown-list">
            <div className="breakdown-item" onClick={() => navigate('/tasks?status=todo')}>
              <span>To Do</span>
              <span className="pill pill-gray">{stats.tasks_by_status.todo}</span>
            </div>
            <div className="breakdown-item" onClick={() => navigate('/tasks?status=in_progress')}>
              <span>In Progress</span>
              <span className="pill pill-blue">{stats.tasks_by_status.in_progress}</span>
            </div>
            <div className="breakdown-item" onClick={() => navigate('/tasks?status=completed')}>
              <span>Completed</span>
              <span className="pill pill-green">{stats.tasks_by_status.completed}</span>
            </div>
            <div className="breakdown-item" onClick={() => navigate('/tasks?status=cancelled')}>
              <span>Cancelled</span>
              <span className="pill pill-red">{stats.tasks_by_status.cancelled}</span>
            </div>
          </div>
        </div>
        <div className="card" style={{ padding: '1.25rem' }}>
          <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '0.75rem' }}>Tasks by Priority</h3>
          <div className="breakdown-list">
            <div className="breakdown-item" onClick={() => navigate('/tasks?priority=low')}>
              <span>Low</span>
              <span className="pill pill-gray">{stats.tasks_by_priority.low}</span>
            </div>
            <div className="breakdown-item" onClick={() => navigate('/tasks?priority=medium')}>
              <span>Medium</span>
              <span className="pill pill-yellow">{stats.tasks_by_priority.medium}</span>
            </div>
            <div className="breakdown-item" onClick={() => navigate('/tasks?priority=high')}>
              <span>High</span>
              <span className="pill pill-orange">{stats.tasks_by_priority.high}</span>
            </div>
            <div className="breakdown-item" onClick={() => navigate('/tasks?priority=urgent')}>
              <span>Urgent</span>
              <span className="pill pill-red">{stats.tasks_by_priority.urgent}</span>
            </div>
          </div>
        </div>
        <div className="card" style={{ padding: '1.25rem' }}>
          <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '0.75rem' }}>Projects by Status</h3>
          <div className="breakdown-list">
            <div className="breakdown-item" onClick={() => navigate('/projects?status=active')}>
              <span>Active</span>
              <span className="pill pill-green">{stats.projects_by_status.active}</span>
            </div>
            <div className="breakdown-item" onClick={() => navigate('/projects?status=completed')}>
              <span>Completed</span>
              <span className="pill pill-blue">{stats.projects_by_status.completed}</span>
            </div>
            <div className="breakdown-item" onClick={() => navigate('/projects?status=on_hold')}>
              <span>On Hold</span>
              <span className="pill pill-yellow">{stats.projects_by_status.on_hold}</span>
            </div>
            <div className="breakdown-item" onClick={() => navigate('/projects?status=archived')}>
              <span>Archived</span>
              <span className="pill pill-gray">{stats.projects_by_status.archived}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}