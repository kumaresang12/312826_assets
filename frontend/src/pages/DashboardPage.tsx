import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats, get_phase_progress, get_recent_activity } from '../api-client';
import type { DashboardStats, PhaseProgress, ActivityItem } from '../types';

export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [phases, setPhases] = useState<PhaseProgress[]>([]);
  const [activity, setActivity] = useState<ActivityItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [s, p, a] = await Promise.all([
        get_dashboard_stats(),
        get_phase_progress(),
        get_recent_activity(10),
      ]);
      setStats(s);
      setPhases(p);
      setActivity(a);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleRefresh = () => {
    loadData();
    setToast('Dashboard refreshed');
    setTimeout(() => setToast(null), 3000);
  };

  const formatTime = (ts: string) => {
    const d = new Date(ts);
    return d.toLocaleDateString() + ' ' + d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="empty-state"><p className="empty-state-text">Error: {error}</p><button className="btn btn-primary" onClick={loadData}>Retry</button></div>;
  if (!stats) return null;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Dashboard</h1>
        <button className="btn btn-secondary" onClick={handleRefresh}>🔄 Refresh</button>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/components')}>
          <div className="stat-value">{stats.total_components}</div>
          <div className="stat-label">Total Components</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/components?migration_status=completed')}>
          <div className="stat-value" style={{ color: 'var(--color-success)' }}>{stats.completed_components}</div>
          <div className="stat-label">Completed</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/components?migration_status=in_progress')}>
          <div className="stat-value" style={{ color: 'var(--color-primary)' }}>{stats.in_progress_components}</div>
          <div className="stat-label">In Progress</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/components?migration_status=blocked')}>
          <div className="stat-value" style={{ color: 'var(--color-danger)' }}>{stats.blocked_components}</div>
          <div className="stat-label">Blocked</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/tasks')}>
          <div className="stat-value" style={{ color: 'var(--color-danger)' }}>{stats.overdue_tasks}</div>
          <div className="stat-label">Overdue Tasks</div>
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', marginBottom: '1.5rem' }}>
        <div className="card">
          <h3 style={{ marginBottom: '1rem', fontSize: '1rem', fontWeight: '600' }}>Overall Progress</h3>
          <div style={{ marginBottom: '0.5rem' }}>
            <span style={{ fontWeight: '600', fontSize: '1.5rem' }}>{stats.overall_progress_percent.toFixed(1)}%</span>
            <span style={{ color: 'var(--color-gray-500)', marginLeft: '0.5rem' }}>complete</span>
          </div>
          <div className="progress-bar">
            <div className="progress-fill" style={{ width: `${stats.overall_progress_percent}%` }} />
          </div>
          <div style={{ marginTop: '1rem', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', fontSize: '0.875rem' }}>
            <div><span style={{ color: 'var(--color-gray-500)' }}>TypeScript Coverage:</span> <strong>{stats.typescript_coverage_percent.toFixed(1)}%</strong></div>
            <div><span style={{ color: 'var(--color-gray-500)' }}>Current Phase:</span> <strong>{stats.current_phase}</strong></div>
            <div><span style={{ color: 'var(--color-gray-500)' }}>Weeks Elapsed:</span> <strong>{stats.weeks_elapsed}</strong></div>
            <div><span style={{ color: 'var(--color-gray-500)' }}>Weeks Remaining:</span> <strong>{stats.weeks_remaining}</strong></div>
          </div>
        </div>
        <div className="card">
          <h3 style={{ marginBottom: '1rem', fontSize: '1rem', fontWeight: '600' }}>Tasks Summary</h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div><div className="stat-value" style={{ fontSize: '1.5rem' }}>{stats.total_tasks}</div><div className="stat-label">Total Tasks</div></div>
            <div><div className="stat-value" style={{ fontSize: '1.5rem', color: 'var(--color-success)' }}>{stats.completed_tasks}</div><div className="stat-label">Completed</div></div>
          </div>
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
        <div className="card">
          <h3 style={{ marginBottom: '1rem', fontSize: '1rem', fontWeight: '600' }}>Phase Progress</h3>
          <div className="phase-list">
            {phases.map((p) => (
              <div key={p.phase} className="phase-item" onClick={() => navigate(`/components?phase=${p.phase}`)}>
                <div className={`phase-number ${p.status}`}>{p.phase}</div>
                <div className="phase-info">
                  <div className="phase-name">{p.phase_name}</div>
                  <div className="phase-stats">{p.completed_components}/{p.total_components} components</div>
                </div>
                <div className="phase-progress">
                  <div className="progress-bar">
                    <div className="progress-fill" style={{ width: `${p.progress_percent}%` }} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="card">
          <h3 style={{ marginBottom: '1rem', fontSize: '1rem', fontWeight: '600' }}>Recent Activity</h3>
          <div className="activity-list">
            {activity.length === 0 ? (
              <p style={{ color: 'var(--color-gray-500)', padding: '1rem 0' }}>No recent activity</p>
            ) : (
              activity.map((a) => (
                <div
                  key={a.id}
                  className="activity-item"
                  onClick={() => navigate(`/${a.entity_type === 'component' ? 'components' : 'tasks'}/${a.entity_id}`)}
                >
                  <div className={`activity-icon ${a.entity_type}`}>
                    {a.entity_type === 'component' ? '🧩' : '✅'}
                  </div>
                  <div className="activity-content">
                    <div className="activity-title">{a.description}</div>
                    <div className="activity-time">{formatTime(a.timestamp)}</div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}