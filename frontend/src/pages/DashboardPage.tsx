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

  if (loading) {
    return <div className="loading"><div className="spinner"></div>Loading dashboard...</div>;
  }

  if (error) {
    return <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>;
  }

  if (!stats) return null;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Dashboard</h1>
        <button className="refresh-btn" onClick={loadStats} title="Refresh">🔄</button>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/components')}>
          <div className="stat-value">{stats.total_components}</div>
          <div className="stat-label">Total Components</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/components?status=completed')}>
          <div className="stat-value" style={{ color: 'var(--success)' }}>{stats.components_by_status.completed}</div>
          <div className="stat-label">Completed</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/components?status=in_progress')}>
          <div className="stat-value" style={{ color: 'var(--info)' }}>{stats.components_by_status.in_progress}</div>
          <div className="stat-label">In Progress</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/tasks')}>
          <div className="stat-value" style={{ color: 'var(--danger)' }}>{stats.overdue_tasks_count}</div>
          <div className="stat-label">Overdue Tasks</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/developers?is_active=true')}>
          <div className="stat-value" style={{ color: 'var(--purple)' }}>{stats.active_developers}</div>
          <div className="stat-label">Active Developers</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.completion_percentage.toFixed(1)}%</div>
          <div className="stat-label">Overall Progress</div>
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1rem' }}>
        <div className="card">
          <h3 style={{ marginBottom: '1rem', fontSize: '1rem' }}>Components by Status</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Pending</span><span className="pill pill-gray">{stats.components_by_status.pending}</span></div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>In Progress</span><span className="pill pill-blue">{stats.components_by_status.in_progress}</span></div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Migrated</span><span className="pill pill-purple">{stats.components_by_status.migrated}</span></div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Testing</span><span className="pill pill-yellow">{stats.components_by_status.testing}</span></div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Completed</span><span className="pill pill-green">{stats.components_by_status.completed}</span></div>
          </div>
        </div>
        <div className="card">
          <h3 style={{ marginBottom: '1rem', fontSize: '1rem' }}>Components by State Type</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Redux</span><span className="pill pill-purple">{stats.components_by_state_type.redux}</span></div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Context API</span><span className="pill pill-teal">{stats.components_by_state_type.context_api}</span></div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Local State</span><span className="pill pill-gray">{stats.components_by_state_type.local_state}</span></div>
          </div>
        </div>
        <div className="card">
          <h3 style={{ marginBottom: '1rem', fontSize: '1rem' }}>Tasks by Status</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>To Do</span><span className="pill pill-gray">{stats.tasks_by_status.todo}</span></div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>In Progress</span><span className="pill pill-blue">{stats.tasks_by_status.in_progress}</span></div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Review</span><span className="pill pill-yellow">{stats.tasks_by_status.review}</span></div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Done</span><span className="pill pill-green">{stats.tasks_by_status.done}</span></div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Blocked</span><span className="pill pill-red">{stats.tasks_by_status.blocked}</span></div>
          </div>
        </div>
        <div className="card">
          <h3 style={{ marginBottom: '1rem', fontSize: '1rem' }}>Hours Tracking</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Estimated Hours</span><strong>{stats.total_estimated_hours.toFixed(1)}h</strong></div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Actual Hours</span><strong>{stats.total_actual_hours.toFixed(1)}h</strong></div>
          </div>
        </div>
      </div>
    </div>
  );
}