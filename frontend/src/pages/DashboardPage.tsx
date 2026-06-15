import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStatsResponse } from '../types';

export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    setLoading(true);
    try {
      const data = await get_dashboard_stats();
      setStats(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const getEndOfWeek = () => {
    const d = new Date();
    d.setDate(d.getDate() + (7 - d.getDay()));
    return d.toISOString().split('T')[0];
  };

  if (loading) return <div className="loading-spinner" />;
  if (error) return <div className="card"><div className="card-body" style={{ color: 'var(--accent-red)' }}>{error}</div></div>;
  if (!stats) return null;

  return (
    <div>
      <div className="page-header">
        <h2 className="page-header-title">Dashboard</h2>
        <button className="btn btn-secondary" onClick={loadStats}>🔄 Refresh</button>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/tasks')}>
          <div className="stat-header">
            <div className="stat-icon blue">📋</div>
          </div>
          <div className="stat-value">{stats.total_tasks}</div>
          <div className="stat-label">Total Tasks</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/tasks?is_overdue=true')}>
          <div className="stat-header">
            <div className="stat-icon red">⚠️</div>
          </div>
          <div className="stat-value">{stats.overdue_count}</div>
          <div className="stat-label">Overdue Tasks</div>
        </div>
        <div className="stat-card" onClick={() => navigate(`/tasks?due_date_to=${getEndOfWeek()}`)}>
          <div className="stat-header">
            <div className="stat-icon yellow">📅</div>
          </div>
          <div className="stat-value">{stats.due_this_week}</div>
          <div className="stat-label">Due This Week</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/worklist/my-tasks')}>
          <div className="stat-header">
            <div className="stat-icon green">✓</div>
          </div>
          <div className="stat-value">{stats.completion_rate.toFixed(1)}%</div>
          <div className="stat-label">Completion Rate</div>
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Tasks by Status</h3>
          </div>
          <div className="card-body">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {Object.entries(stats.tasks_by_status).map(([status, count]) => (
                <div key={status} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span className={`pill pill-${status}`}>{status.replace('_', ' ')}</span>
                  <span style={{ fontWeight: 600 }}>{count}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Tasks by Priority</h3>
          </div>
          <div className="card-body">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {Object.entries(stats.tasks_by_priority).map(([priority, count]) => (
                <div key={priority} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span className={`pill pill-${priority}`}>{priority}</span>
                  <span style={{ fontWeight: 600 }}>{count}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
      <div className="card" style={{ marginTop: '24px' }}>
        <div className="card-header">
          <h3 className="card-title">Recent Activity</h3>
        </div>
        <div className="card-body">
          {stats.recent_activity.length === 0 ? (
            <p style={{ color: 'var(--text-muted)' }}>No recent activity</p>
          ) : (
            stats.recent_activity.map(a => (
              <div key={a.id} className="activity-item" onClick={() => navigate(`/tasks/${a.task_id}`)} style={{ cursor: 'pointer' }}>
                <div className="activity-dot" />
                <div className="activity-content">
                  <div className="activity-text">
                    <strong>{a.user?.full_name || 'User'}</strong> {a.action.replace('_', ' ')}
                    {a.field_changed && ` ${a.field_changed}`}
                    {a.new_value && ` to "${a.new_value}"`}
                  </div>
                  <div className="activity-time">{new Date(a.created_at).toLocaleString()}</div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}