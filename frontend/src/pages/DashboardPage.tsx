import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStats } from '../types';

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

  if (loading) return <div className="loading"><div className="spinner"></div></div>;
  if (error) return <div className="empty-state"><div className="empty-state-title">Error</div><p>{error}</p></div>;
  if (!stats) return null;

  const statusColors: Record<string, string> = {
    pending: 'gray', in_progress: 'blue', testing: 'yellow', completed: 'green', blocked: 'red',
    todo: 'gray', review: 'purple', done: 'green'
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <button className="btn btn-secondary" onClick={loadStats}>↻ Refresh</button>
      </div>
      <div className="stats-grid">
        <div className="stat-card accent no-hover">
          <div className="stat-label">Total Components</div>
          <div className="stat-value">{stats.total_components}</div>
        </div>
        <div className="stat-card success" onClick={() => navigate('/components?status=completed')}>
          <div className="stat-label">Completed</div>
          <div className="stat-value">{stats.components_by_status.completed}</div>
        </div>
        <div className="stat-card warning" onClick={() => navigate('/tasks')}>
          <div className="stat-label">Total Tasks</div>
          <div className="stat-value">{stats.total_tasks}</div>
        </div>
        <div className="stat-card danger" onClick={() => navigate('/tasks?status=blocked')}>
          <div className="stat-label">Overdue Tasks</div>
          <div className="stat-value">{stats.overdue_tasks}</div>
        </div>
      </div>
      <div className="stats-grid">
        <div className="stat-card no-hover">
          <div className="stat-label">Completion</div>
          <div className="stat-value">{stats.completion_percentage.toFixed(1)}%</div>
        </div>
        <div className="stat-card no-hover">
          <div className="stat-label">Team Members</div>
          <div className="stat-value">{stats.active_team_members} / {stats.total_team_members}</div>
        </div>
        <div className="stat-card no-hover">
          <div className="stat-label">Avg React Proficiency</div>
          <div className="stat-value">{stats.avg_react_proficiency.toFixed(1)}</div>
        </div>
      </div>
      <div className="breakdown-section">
        <h3 className="section-title">Components by Status</h3>
        <div className="breakdown-grid">
          {Object.entries(stats.components_by_status).map(([key, value]) => (
            <div key={key} className="breakdown-item" onClick={() => navigate(`/components?status=${key}`)}>
              <span className={`pill pill-${statusColors[key] || 'gray'}`}>{key.replace('_', ' ')}</span>
              <span className="breakdown-value">{value}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="breakdown-section">
        <h3 className="section-title">Tasks by Status</h3>
        <div className="breakdown-grid">
          {Object.entries(stats.tasks_by_status).map(([key, value]) => (
            <div key={key} className="breakdown-item" onClick={() => navigate(`/tasks?status=${key}`)}>
              <span className={`pill pill-${statusColors[key] || 'gray'}`}>{key.replace('_', ' ')}</span>
              <span className="breakdown-value">{value}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}