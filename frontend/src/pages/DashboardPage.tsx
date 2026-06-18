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
  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="empty-state"><div className="empty-state-title">Error</div><p>{error}</p></div>;
  if (!stats) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/users')}>
          <div className="stat-label">Total Users</div>
          <div className="stat-value">{stats.total_users}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/projects')}>
          <div className="stat-label">Total Projects</div>
          <div className="stat-value">{stats.total_projects}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/tasks')}>
          <div className="stat-label">Total Tasks</div>
          <div className="stat-value">{stats.total_tasks}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/projects?status=active')}>
          <div className="stat-label">Active Projects</div>
          <div className="stat-value">{stats.active_projects}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/tasks')}>
          <div className="stat-label">Overdue Tasks</div>
          <div className="stat-value" style={{ color: stats.overdue_tasks > 0 ? 'var(--danger)' : undefined }}>{stats.overdue_tasks}</div>
        </div>
      </div>
      <div className="stats-grid">
        <div className="card" style={{ padding: '1.25rem' }}>
          <h3 style={{ marginBottom: '1rem', fontSize: '1rem', fontWeight: 600 }}>Tasks by Status</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>To Do</span><span className="pill pill-gray">{stats.tasks_by_status.todo}</span></div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>In Progress</span><span className="pill pill-blue">{stats.tasks_by_status.in_progress}</span></div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Review</span><span className="pill pill-yellow">{stats.tasks_by_status.review}</span></div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Done</span><span className="pill pill-green">{stats.tasks_by_status.done}</span></div>
          </div>
        </div>
        <div className="card" style={{ padding: '1.25rem' }}>
          <h3 style={{ marginBottom: '1rem', fontSize: '1rem', fontWeight: 600 }}>Tasks by Priority</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Low</span><span className="pill pill-gray">{stats.tasks_by_priority.low}</span></div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Medium</span><span className="pill pill-blue">{stats.tasks_by_priority.medium}</span></div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>High</span><span className="pill pill-orange">{stats.tasks_by_priority.high}</span></div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Urgent</span><span className="pill pill-red">{stats.tasks_by_priority.urgent}</span></div>
          </div>
        </div>
      </div>
    </div>
  );
}