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
  if (error) return <div className="error-message">{error}</div>;
  if (!stats) return null;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
      </div>
      <div className="stats-grid">
        <div className="card stat-card" onClick={() => navigate('/migration-tasks')}>
          <div className="stat-value">{stats.total_tasks}</div>
          <div className="stat-label">Total Tasks</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/migration-tasks?status=completed')}>
          <div className="stat-value" style={{ color: 'var(--color-success)' }}>{stats.tasks_by_status.completed}</div>
          <div className="stat-label">Completed</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/migration-tasks?status=in_progress')}>
          <div className="stat-value" style={{ color: 'var(--color-info)' }}>{stats.tasks_by_status.in_progress}</div>
          <div className="stat-label">In Progress</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/feature-flags')}>
          <div className="stat-value">{stats.total_feature_flags}</div>
          <div className="stat-label">Feature Flags ({stats.enabled_flags} enabled)</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/shared-components')}>
          <div className="stat-value">{stats.total_shared_components}</div>
          <div className="stat-label">Shared Components</div>
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }}>
        <div className="card" style={{ padding: '20px' }}>
          <h3 style={{ marginBottom: '16px', fontSize: '16px', fontWeight: '600' }}>Tasks by Status</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span className="pill pill-warning">Pending</span><span>{stats.tasks_by_status.pending}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span className="pill pill-info">In Progress</span><span>{stats.tasks_by_status.in_progress}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span className="pill pill-success">Completed</span><span>{stats.tasks_by_status.completed}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span className="pill pill-error">Blocked</span><span>{stats.tasks_by_status.blocked}</span>
            </div>
          </div>
        </div>
        <div className="card" style={{ padding: '20px' }}>
          <h3 style={{ marginBottom: '16px', fontSize: '16px', fontWeight: '600' }}>Tasks by Priority</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span className="pill pill-gray">Low</span><span>{stats.tasks_by_priority.low}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span className="pill pill-info">Medium</span><span>{stats.tasks_by_priority.medium}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span className="pill pill-amber">High</span><span>{stats.tasks_by_priority.high}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span className="pill pill-error">Critical</span><span>{stats.tasks_by_priority.critical}</span>
            </div>
          </div>
        </div>
        <div className="card" style={{ padding: '20px' }}>
          <h3 style={{ marginBottom: '16px', fontSize: '16px', fontWeight: '600' }}>Components by Category</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span className="pill pill-purple">API Client</span><span>{stats.components_by_category.api_client}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span className="pill pill-teal">Utility</span><span>{stats.components_by_category.utility}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span className="pill pill-indigo">Type Definition</span><span>{stats.components_by_category.type_definition}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span className="pill pill-amber">Business Logic</span><span>{stats.components_by_category.business_logic}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}