import { useState, useEffect } from 'react';
import { get_dashboard_stats, get_recent_activities } from '../api-client';
import type { DashboardStatsResponse, ActivityResponse } from '../types';
export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null);
  const [activities, setActivities] = useState<ActivityResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [s, a] = await Promise.all([get_dashboard_stats(), get_recent_activities(10)]);
      setStats(s);
      setActivities(a.items);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, []);
  const formatTime = (iso: string) => {
    const d = new Date(iso);
    const now = new Date();
    const diff = (now.getTime() - d.getTime()) / 1000;
    if (diff < 60) return 'Just now';
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    return d.toLocaleDateString();
  };
  const actionIcon = (action: string) => {
    switch (action) {
      case 'user_created': return '👤';
      case 'user_updated': return '✏️';
      case 'user_deleted': return '🗑️';
      case 'user_login': return '🔐';
      case 'settings_changed': return '⚙️';
      default: return '📋';
    }
  };
  if (loading) return <div className="spinner" />;
  if (error) return <div className="card" style={{ color: 'var(--error)' }}>Error: {error}</div>;
  return (
    <div>
      <div className="page-header">
        <h2 className="page-title">Dashboard</h2>
        <button className="btn btn-secondary" onClick={loadData}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M23 4v6h-6"/><path d="M1 20v-6h6"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/></svg>
          Refresh
        </button>
      </div>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Total Users</div>
          <div className="stat-value">{stats?.total_users ?? 0}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Active Users</div>
          <div className="stat-value">{stats?.active_users ?? 0}</div>
          <div className="stat-sub" style={{ color: 'var(--success)' }}>Online now</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Pending Users</div>
          <div className="stat-value">{stats?.pending_users ?? 0}</div>
          <div className="stat-sub" style={{ color: 'var(--warning)' }}>Awaiting approval</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">New This Month</div>
          <div className="stat-value">{stats?.new_users_this_month ?? 0}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Active Sessions</div>
          <div className="stat-value">{stats?.active_sessions ?? 0}</div>
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
        <div className="card">
          <h3 style={{ marginBottom: 16, fontWeight: 600 }}>Users by Role</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="pill pill-admin">Admin</span>
              <span style={{ fontWeight: 600 }}>{stats?.users_by_role.admin ?? 0}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="pill pill-manager">Manager</span>
              <span style={{ fontWeight: 600 }}>{stats?.users_by_role.manager ?? 0}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="pill pill-user">User</span>
              <span style={{ fontWeight: 600 }}>{stats?.users_by_role.user ?? 0}</span>
            </div>
          </div>
        </div>
        <div className="card">
          <h3 style={{ marginBottom: 16, fontWeight: 600 }}>Recent Activity</h3>
          {activities.length === 0 ? (
            <div className="empty-state">No recent activities</div>
          ) : (
            <div className="activities-list">
              {activities.map(a => (
                <div key={a.id} className="activity-item">
                  <div className="activity-icon">{actionIcon(a.action)}</div>
                  <div className="activity-content">
                    <div className="activity-desc">{a.description}</div>
                    <div className="activity-time">{a.user_name && `by ${a.user_name} · `}{formatTime(a.created_at)}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}