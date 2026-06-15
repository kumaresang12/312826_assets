import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats, get_recent_activity } from '../api-client';
import type { DashboardStatsResponse, RecentActivityResponse, ActivityItem } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null);
  const [activity, setActivity] = useState<RecentActivityResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [statsData, activityData] = await Promise.all([get_dashboard_stats(), get_recent_activity(10)]);
      setStats(statsData);
      setActivity(activityData);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData();
  }, []);
  const getActionIcon = (action: string) => {
    switch (action) {
      case 'CREATED': return 'created';
      case 'UPDATED': return 'updated';
      case 'STATUS_CHANGED': return 'status';
      case 'ASSIGNED':
      case 'UNASSIGNED': return 'assigned';
      case 'DELETED': return 'deleted';
      default: return 'updated';
    }
  };
  const getActionEmoji = (action: string) => {
    switch (action) {
      case 'CREATED': return '✨';
      case 'UPDATED': return '✏️';
      case 'STATUS_CHANGED': return '🔄';
      case 'ASSIGNED': return '👤';
      case 'UNASSIGNED': return '👤';
      case 'DELETED': return '🗑️';
      default: return '📝';
    }
  };
  const formatTime = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'Just now';
    if (mins < 60) return `${mins}m ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    return `${days}d ago`;
  };
  if (loading) {
    return (
      <div>
        <div className="page-header">
          <div>
            <h1 className="page-title">Dashboard</h1>
            <p className="page-subtitle">Overview of your task management</p>
          </div>
        </div>
        <div className="stats-grid">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="stat-card">
              <div className="loading-skeleton" style={{ width: 48, height: 48, borderRadius: 8 }} />
              <div className="loading-skeleton" style={{ width: 80, height: 32, marginTop: 16 }} />
              <div className="loading-skeleton" style={{ width: 100, height: 16, marginTop: 8 }} />
            </div>
          ))}
        </div>
      </div>
    );
  }
  if (error) {
    return (
      <div className="empty-state">
        <div className="empty-icon">⚠️</div>
        <div className="empty-title">Failed to load dashboard</div>
        <div className="empty-text">{error}</div>
        <button className="btn btn-primary" onClick={loadData}>Retry</button>
      </div>
    );
  }
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">Overview of your task management</p>
        </div>
        <button className="btn btn-secondary" onClick={loadData}>
          🔄 Refresh
        </button>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/tasks')}>
          <div className="stat-icon blue">📋</div>
          <div className="stat-value">{stats?.total_tasks || 0}</div>
          <div className="stat-label">Total Tasks</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/tasks?status=TO_DO')}>
          <div className="stat-icon gray">📝</div>
          <div className="stat-value">{stats?.tasks_by_status?.TO_DO || 0}</div>
          <div className="stat-label">To Do</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/tasks?status=IN_PROGRESS')}>
          <div className="stat-icon yellow">⏳</div>
          <div className="stat-value">{stats?.tasks_by_status?.IN_PROGRESS || 0}</div>
          <div className="stat-label">In Progress</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/tasks?status=DONE')}>
          <div className="stat-icon green">✅</div>
          <div className="stat-value">{stats?.tasks_by_status?.DONE || 0}</div>
          <div className="stat-label">Completed</div>
        </div>
      </div>
      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Priority Breakdown</h3>
          </div>
          <div className="card-body">
            <div className="stat-card" style={{ marginBottom: 12 }} onClick={() => navigate('/tasks?priority=HIGH')}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="pill pill-high">HIGH</span>
                <span style={{ fontSize: 24, fontWeight: 700 }}>{stats?.tasks_by_priority?.HIGH || 0}</span>
              </div>
            </div>
            <div className="stat-card" style={{ marginBottom: 12 }} onClick={() => navigate('/tasks?priority=MEDIUM')}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="pill pill-medium">MEDIUM</span>
                <span style={{ fontSize: 24, fontWeight: 700 }}>{stats?.tasks_by_priority?.MEDIUM || 0}</span>
              </div>
            </div>
            <div className="stat-card" onClick={() => navigate('/tasks?priority=LOW')}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="pill pill-low">LOW</span>
                <span style={{ fontSize: 24, fontWeight: 700 }}>{stats?.tasks_by_priority?.LOW || 0}</span>
              </div>
            </div>
          </div>
        </div>
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Today's Stats</h3>
          </div>
          <div className="card-body">
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
              <div className="stat-card">
                <div className="stat-icon green">🎉</div>
                <div className="stat-value">{stats?.tasks_completed_today || 0}</div>
                <div className="stat-label">Completed Today</div>
              </div>
              <div className="stat-card">
                <div className="stat-icon blue">🆕</div>
                <div className="stat-value">{stats?.tasks_created_today || 0}</div>
                <div className="stat-label">Created Today</div>
              </div>
              <div className="stat-card">
                <div className="stat-icon red">⏰</div>
                <div className="stat-value">{stats?.overdue_tasks || 0}</div>
                <div className="stat-label">Overdue</div>
              </div>
              <div className="stat-card">
                <div className="stat-icon purple">❓</div>
                <div className="stat-value">{stats?.unassigned_tasks || 0}</div>
                <div className="stat-label">Unassigned</div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="card" style={{ marginTop: 24 }}>
        <div className="card-header">
          <h3 className="card-title">Recent Activity</h3>
        </div>
        <div className="card-body">
          {activity?.items && activity.items.length > 0 ? (
            <div className="activity-list">
              {activity.items.map((item: ActivityItem) => (
                <div key={item.id} className="activity-item" onClick={() => navigate(`/tasks/${item.task_id}`)}>
                  <div className={`activity-icon ${getActionIcon(item.action)}`}>
                    {getActionEmoji(item.action)}
                  </div>
                  <div className="activity-content">
                    <div className="activity-text">
                      <strong>{item.user.name}</strong>{' '}
                      {item.action.toLowerCase().replace('_', ' ')} task{' '}
                      <strong>"{item.task_title}"</strong>
                      {item.description && <span> — {item.description}</span>}
                    </div>
                    <div className="activity-time">{formatTime(item.timestamp)}</div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <div className="empty-icon">📭</div>
              <div className="empty-title">No recent activity</div>
              <div className="empty-text">Activity will appear here as tasks are created and updated</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}