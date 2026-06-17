import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStatsResponse } from '../types';
export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();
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
    return <div className="loading"><div className="spinner" />Loading dashboard...</div>;
  }
  if (error) {
    return <div className="empty-state"><p>Error: {error}</p></div>;
  }
  if (!stats) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <button className="btn btn-secondary" onClick={loadStats}>
          <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" width="16" height="16"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
          Refresh
        </button>
      </div>
      <div className="stats-grid">
        <div className="stat-card total" onClick={() => navigate('/users')}>
          <div className="stat-label">Total Users</div>
          <div className="stat-value">{stats.total_users}</div>
        </div>
        <div className="stat-card active" onClick={() => navigate('/users?status=active')}>
          <div className="stat-label">Active Users</div>
          <div className="stat-value">{stats.active_users}</div>
        </div>
        <div className="stat-card inactive" onClick={() => navigate('/users?status=inactive')}>
          <div className="stat-label">Inactive Users</div>
          <div className="stat-value">{stats.inactive_users}</div>
        </div>
        <div className="stat-card pending" onClick={() => navigate('/users?status=pending')}>
          <div className="stat-label">Pending Users</div>
          <div className="stat-value">{stats.pending_users}</div>
        </div>
      </div>
      <div className="card" style={{ padding: '1.5rem' }}>
        <div className="roles-section">
          <h4>Users by Role</h4>
          <div className="roles-grid">
            <div className="role-stat">
              <div className="value" style={{ color: '#8b5cf6' }}>{stats.users_by_role.admin}</div>
              <div className="label">Admin</div>
            </div>
            <div className="role-stat">
              <div className="value" style={{ color: '#3b82f6' }}>{stats.users_by_role.manager}</div>
              <div className="label">Manager</div>
            </div>
            <div className="role-stat">
              <div className="value" style={{ color: '#6b7280' }}>{stats.users_by_role.user}</div>
              <div className="label">User</div>
            </div>
          </div>
        </div>
        <div style={{ marginTop: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div className="stat-label">Recent Signups (7 days)</div>
            <div style={{ fontSize: '1.25rem', fontWeight: 600 }}>{stats.recent_signups}</div>
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--gray-400)' }}>
            Last updated: {new Date(stats.last_updated).toLocaleString()}
          </div>
        </div>
      </div>
    </div>
  );
}