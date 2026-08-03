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
        <div className="stat-card" onClick={() => navigate('/tasks')}>
          <div className="stat-label">Total Tasks</div>
          <div className="stat-value">{stats.total_tasks}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/issues?status=open')}>
          <div className="stat-label">Open Issues</div>
          <div className="stat-value danger">{stats.open_issues_count}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/tasks')}>
          <div className="stat-label">Overdue Tasks</div>
          <div className="stat-value danger">{stats.overdue_tasks_count}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/team?is_active=true')}>
          <div className="stat-label">Active Team</div>
          <div className="stat-value">{stats.active_team_members}</div>
        </div>
      </div>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Completion Rate</div>
          <div className="stat-value">{stats.completion_percentage.toFixed(1)}%</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Critical Issues</div>
          <div className="stat-value danger">{stats.critical_issues_count}</div>
        </div>
      </div>
      <div className="stats-grid" style={{ marginTop: '1.5rem' }}>
        <div className="card">
          <h3 style={{ marginBottom: '1rem' }}>Tasks by Status</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span className="pill pill-status-not_started">Not Started</span>
              <strong>{stats.tasks_by_status.not_started}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span className="pill pill-status-in_progress">In Progress</span>
              <strong>{stats.tasks_by_status.in_progress}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span className="pill pill-status-blocked">Blocked</span>
              <strong>{stats.tasks_by_status.blocked}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span className="pill pill-status-completed">Completed</span>
              <strong>{stats.tasks_by_status.completed}</strong>
            </div>
          </div>
        </div>
        <div className="card">
          <h3 style={{ marginBottom: '1rem' }}>Tasks by Phase</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>Core Migration</span>
              <strong>{stats.tasks_by_phase.core_migration}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>Feature Completion</span>
              <strong>{stats.tasks_by_phase.feature_completion}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>Cutover</span>
              <strong>{stats.tasks_by_phase.cutover}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>Stabilization</span>
              <strong>{stats.tasks_by_phase.stabilization}</strong>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}