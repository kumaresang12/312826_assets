import { useEffect, useState } from 'react';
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
  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="empty-state">Error: {error}</div>;
  if (!stats) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
      </div>
      <div className="stats-grid">
        <div className="card stat-card clickable" onClick={() => navigate('/projects')}>
          <div className="stat-label">Total Projects</div>
          <div className="stat-value">{stats.total_projects}</div>
        </div>
        <div className="card stat-card clickable" onClick={() => navigate('/projects?status=active')}>
          <div className="stat-label">Active Projects</div>
          <div className="stat-value">{stats.active_projects}</div>
        </div>
        <div className="card stat-card clickable" onClick={() => navigate('/tasks')}>
          <div className="stat-label">Total Tasks</div>
          <div className="stat-value">{stats.total_tasks}</div>
        </div>
        <div className="card stat-card clickable" onClick={() => navigate('/tasks?status=todo')}>
          <div className="stat-label">Overdue Tasks</div>
          <div className="stat-value" style={{ color: 'var(--color-error)' }}>{stats.overdue_tasks}</div>
        </div>
        <div className="card stat-card">
          <div className="stat-label">Team Members</div>
          <div className="stat-value">{stats.team_member_count}</div>
        </div>
      </div>
      <div className="card" style={{ padding: '1.25rem', marginBottom: '1rem' }}>
        <h3 className="section-title">Tasks by Status</h3>
        <div className="status-grid">
          <div className="card stat-card clickable" onClick={() => navigate('/tasks?status=todo')}>
            <div className="stat-label">To Do</div>
            <div className="stat-value">{stats.tasks_by_status.todo}</div>
          </div>
          <div className="card stat-card clickable" onClick={() => navigate('/tasks?status=in_progress')}>
            <div className="stat-label">In Progress</div>
            <div className="stat-value">{stats.tasks_by_status.in_progress}</div>
          </div>
          <div className="card stat-card clickable" onClick={() => navigate('/tasks?status=review')}>
            <div className="stat-label">In Review</div>
            <div className="stat-value">{stats.tasks_by_status.review}</div>
          </div>
          <div className="card stat-card clickable" onClick={() => navigate('/tasks?status=done')}>
            <div className="stat-label">Done</div>
            <div className="stat-value">{stats.tasks_by_status.done}</div>
          </div>
        </div>
      </div>
      <div className="card" style={{ padding: '1.25rem' }}>
        <h3 className="section-title">Tasks by Priority</h3>
        <div className="status-grid">
          <div className="card stat-card">
            <div className="stat-label">Low</div>
            <div className="stat-value">{stats.tasks_by_priority.low}</div>
          </div>
          <div className="card stat-card">
            <div className="stat-label">Medium</div>
            <div className="stat-value">{stats.tasks_by_priority.medium}</div>
          </div>
          <div className="card stat-card">
            <div className="stat-label">High</div>
            <div className="stat-value">{stats.tasks_by_priority.high}</div>
          </div>
          <div className="card stat-card">
            <div className="stat-label">Urgent</div>
            <div className="stat-value" style={{ color: 'var(--color-error)' }}>{stats.tasks_by_priority.urgent}</div>
          </div>
        </div>
      </div>
    </div>
  );
}