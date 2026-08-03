import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStats } from '../types';

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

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
  if (error) return <div className="error-message">{error}</div>;
  if (!stats) return null;

  const componentStatusColors: Record<string, string> = {
    pending: 'pill-gray', in_progress: 'pill-blue', migrated: 'pill-yellow', testing: 'pill-purple', deployed: 'pill-green'
  };
  const taskStatusColors: Record<string, string> = {
    backlog: 'pill-gray', todo: 'pill-blue', in_progress: 'pill-yellow', review: 'pill-purple', done: 'pill-green'
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
      </div>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Total Components</div>
          <div className="stat-value">{stats.total_components}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Tasks</div>
          <div className="stat-value">{stats.total_tasks}</div>
        </div>
        <div className="stat-card clickable" onClick={() => navigate('/tasks')}>
          <div className="stat-label">Overdue Tasks</div>
          <div className="stat-value" style={{ color: stats.overdue_tasks > 0 ? 'var(--danger)' : 'inherit' }}>
            {stats.overdue_tasks}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Active Team Members</div>
          <div className="stat-value">{stats.active_team_members}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total FTE</div>
          <div className="stat-value">{stats.total_fte.toFixed(1)}</div>
        </div>
      </div>
      <div className="card">
        <h3 className="section-title">Components by Status</h3>
        <div className="status-breakdown">
          {Object.entries(stats.components_by_status).map(([status, count]) => (
            <div key={status} className="status-item">
              <span className={`pill ${componentStatusColors[status]}`}>{status.replace('_', ' ')}</span>
              <strong>{count}</strong>
            </div>
          ))}
        </div>
        <h3 className="section-title">Tasks by Status</h3>
        <div className="status-breakdown">
          {Object.entries(stats.tasks_by_status).map(([status, count]) => (
            <div key={status} className="status-item">
              <span className={`pill ${taskStatusColors[status]}`}>{status.replace('_', ' ')}</span>
              <strong>{count}</strong>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}