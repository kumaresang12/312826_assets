import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats, list_recent_activity } from '../api-client';
import type { DashboardStatsResponse, ActivityResponse } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null);
  const [activities, setActivities] = useState<ActivityResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [statsData, activityData] = await Promise.all([
        get_dashboard_stats(),
        list_recent_activity(10)
      ]);
      setStats(statsData);
      setActivities(activityData.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData();
  }, []);
  const getActionColor = (action: string) => {
    const colors: Record<string, string> = {
      login: '#dcfce7',
      logout: '#f3f4f6',
      create: '#dbeafe',
      update: '#fef9c3',
      delete: '#fee2e2',
      view: '#f1f5f9',
      export: '#e0e7ff'
    };
    return colors[action] || '#f3f4f6';
  };
  const formatDate = (date: string) => {
    return new Date(date).toLocaleString();
  };
  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
      </div>
    );
  }
  if (error) {
    return <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>;
  }
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <button className="refresh-btn" onClick={loadData} title="Refresh">
          🔄
        </button>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/users')}>
          <div className="stat-value">{stats?.total_users ?? 0}</div>
          <div className="stat-label">Total Users</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/users?status=active')}>
          <div className="stat-value" style={{ color: 'var(--success)' }}>{stats?.active_users ?? 0}</div>
          <div className="stat-label">Active Users</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/users?status=pending')}>
          <div className="stat-value" style={{ color: 'var(--warning)' }}>{stats?.pending_users ?? 0}</div>
          <div className="stat-label">Pending Users</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats?.recent_logins_count ?? 0}</div>
          <div className="stat-label">Recent Logins</div>
        </div>
        <div className="stat-card">
          <div className="stat-value" style={{ color: 'var(--blue)' }}>{stats?.new_users_this_week ?? 0}</div>
          <div className="stat-label">New This Week</div>
        </div>
      </div>
      {stats?.users_by_role && (
        <div className="card" style={{ marginBottom: '1.5rem' }}>
          <h3 style={{ marginBottom: '1rem' }}>Users by Role</h3>
          <div style={{ display: 'flex', gap: '2rem', flexWrap: 'wrap' }}>
            <div><span className="pill pill-admin">Admin</span> {stats.users_by_role.admin}</div>
            <div><span className="pill pill-manager">Manager</span> {stats.users_by_role.manager}</div>
            <div><span className="pill pill-user">User</span> {stats.users_by_role.user}</div>
            <div><span className="pill pill-viewer">Viewer</span> {stats.users_by_role.viewer}</div>
          </div>
        </div>
      )}
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <h3>Recent Activity</h3>
          <span className="link" onClick={() => navigate('/activity')}>View All Activity →</span>
        </div>
        <div className="activity-list">
          {activities.length === 0 ? (
            <div className="empty-state">No recent activity</div>
          ) : (
            activities.map((activity) => (
              <div
                key={activity.id}
                className="activity-item"
                onClick={() => navigate(`/users/${activity.user_id}`)}
              >
                <div
                  className="activity-icon"
                  style={{ background: getActionColor(activity.action_type) }}
                >
                  {activity.action_type.charAt(0).toUpperCase()}
                </div>
                <div className="activity-content">
                  <div className="activity-desc">
                    <strong>{activity.user_name}</strong> {activity.description}
                  </div>
                  <div className="activity-time">{formatDate(activity.created_at)}</div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}