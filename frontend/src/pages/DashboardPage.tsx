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
  useEffect(() => { loadStats(); }, []);
  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="empty-state"><div className="empty-state-title">Error</div><p>{error}</p></div>;
  if (!stats) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Dashboard</h1>
        <button className="btn btn-secondary" onClick={loadStats}>🔄 Refresh</button>
      </div>
      <div className="stats-grid">
        <div className="card stat-card">
          <div className="stat-label">Total Modules</div>
          <div className="stat-value">{stats.total_modules}</div>
        </div>
        <div className="card stat-card">
          <div className="stat-label">Completed Modules</div>
          <div className="stat-value" style={{ color: 'var(--color-success)' }}>{stats.completed_modules}</div>
        </div>
        <div className="card stat-card">
          <div className="stat-label">In Progress</div>
          <div className="stat-value" style={{ color: 'var(--color-blue)' }}>{stats.in_progress_modules}</div>
        </div>
        <div className="card stat-card">
          <div className="stat-label">Blocked</div>
          <div className="stat-value" style={{ color: 'var(--color-error)' }}>{stats.blocked_modules}</div>
        </div>
        <div className="card stat-card">
          <div className="stat-label">Overall Progress</div>
          <div className="stat-value">{stats.overall_progress}%</div>
          <div className="progress-bar" style={{ marginTop: '8px' }}>
            <div className={`progress-fill ${stats.overall_progress <= 50 ? 'progress-low' : stats.overall_progress <= 80 ? 'progress-mid' : 'progress-high'}`} style={{ width: `${stats.overall_progress}%` }} />
          </div>
        </div>
        <div className="card stat-card clickable" onClick={() => navigate('/tasks?status=blocked')}>
          <div className="stat-label">Overdue Tasks ⚠️</div>
          <div className="stat-value" style={{ color: 'var(--color-error)' }}>{stats.overdue_tasks}</div>
        </div>
        <div className="card stat-card">
          <div className="stat-label">Total Tasks</div>
          <div className="stat-value">{stats.total_tasks}</div>
        </div>
        <div className="card stat-card">
          <div className="stat-label">Completed Tasks</div>
          <div className="stat-value" style={{ color: 'var(--color-success)' }}>{stats.completed_tasks}</div>
        </div>
        <div className="card stat-card">
          <div className="stat-label">Team Members</div>
          <div className="stat-value">{stats.team_members_count}</div>
        </div>
        <div className="card stat-card">
          <div className="stat-label">Available Members</div>
          <div className="stat-value" style={{ color: 'var(--color-success)' }}>{stats.available_members}</div>
        </div>
        <div className="card stat-card">
          <div className="stat-label">Current Week</div>
          <div className="stat-value">Week {stats.current_week}</div>
        </div>
        <div className="card stat-card">
          <div className="stat-label">Current Phase</div>
          <div className="stat-value">Phase {stats.current_phase}</div>
        </div>
        <div className="card stat-card">
          <div className="stat-label">Avg Test Coverage</div>
          <div className="stat-value">{stats.average_test_coverage.toFixed(1)}%</div>
        </div>
      </div>
    </div>
  );
}