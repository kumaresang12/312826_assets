import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats, get_recent_activity } from '../api-client';
import type { DashboardStats, RecentActivityItem } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [activity, setActivity] = useState<RecentActivityItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      try {
        const [s, a] = await Promise.all([get_dashboard_stats(), get_recent_activity(10)]);
        setStats(s);
        setActivity(a.items);
      } catch (e) { setError((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, []);
  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="empty-state">{error}</div>;
  if (!stats) return null;
  const formatTime = (dateStr: string) => {
    const d = new Date(dateStr);
    const now = new Date();
    const diff = now.getTime() - d.getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    const days = Math.floor(hrs / 24);
    return `${days}d ago`;
  };
  return (
    <div>
      <div className="page-header"><h1 className="page-title">Dashboard</h1></div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/tasks')}>
          <div className="stat-value">{stats.total_tasks}</div>
          <div className="stat-label">Total Tasks</div>
        </div>
        <div className="stat-card overdue" onClick={() => navigate('/tasks?is_overdue=true')}>
          <div className="stat-value">{stats.overdue_tasks}</div>
          <div className="stat-label">Overdue Tasks</div>
        </div>
        <div className="stat-card warning" onClick={() => navigate('/tasks?status=in_progress')}>
          <div className="stat-value">{stats.tasks_by_status?.in_progress ?? 0}</div>
          <div className="stat-label">In Progress</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/tasks?status=blocked')}>
          <div className="stat-value">{stats.tasks_by_status?.blocked ?? 0}</div>
          <div className="stat-label">Blocked</div>
        </div>
        <div className="stat-card success">
          <div className="stat-value">{stats.tasks_by_status?.completed ?? 0}</div>
          <div className="stat-label">Completed</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.tasks_due_this_week}</div>
          <div className="stat-label">Due This Week</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/users')}>
          <div className="stat-value">{stats.total_users}</div>
          <div className="stat-label">Total Users</div>
        </div>
        <div className="stat-card success">
          <div className="stat-value">{stats.active_users}</div>
          <div className="stat-label">Active Users</div>
        </div>
      </div>
      <div className="card">
        <h2 style={{ marginBottom: '1rem' }}>Recent Activity</h2>
        <div className="activity-list">
          {activity.length === 0 ? (
            <div className="empty-state">No recent activity</div>
          ) : (
            activity.map(item => (
              <div
                key={item.id}
                className="activity-item"
                onClick={() => item.task_id && navigate(`/tasks/${item.task_id}`)}
              >
                <div className="activity-time">{formatTime(item.created_at)}</div>
                <div className="activity-content">
                  <div className="activity-desc">
                    {item.user_name && <strong>{item.user_name}</strong>} {item.description}
                    {item.task_title && (
                      <span className="activity-task"> — {item.task_title}</span>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}