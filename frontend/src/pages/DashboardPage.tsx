import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats, get_my_worklist } from '../api-client';
import type { DashboardStats, Task, ActivityLog } from '../types';
const MOCK_USER_ID = '00000000-0000-0000-0000-000000000001';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      try {
        const [statsRes, worklistRes] = await Promise.all([
          get_dashboard_stats(MOCK_USER_ID),
          get_my_worklist({ user_id: MOCK_USER_ID, page_size: 5, sort_by: 'due_date', order: 'asc' })
        ]);
        setStats(statsRes);
        setTasks(worklistRes.items);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);
  if (loading) {
    return (
      <div>
        <div className="page-header">
          <div>
            <h1 className="page-title">Dashboard</h1>
            <p className="page-subtitle">Welcome back! Here's your overview.</p>
          </div>
        </div>
        <div className="stats-grid">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="skeleton" style={{ height: 140, borderRadius: 'var(--radius-lg)' }} />
          ))}
        </div>
      </div>
    );
  }
  if (error) {
    return <div className="card" style={{ color: 'var(--error)' }}>Error: {error}</div>;
  }
  const formatDate = (date: string | null) => {
    if (!date) return '-';
    return new Date(date).toLocaleDateString();
  };
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">Welcome back! Here's your overview.</p>
        </div>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/worklist')}>
          <div className="stat-card-header">
            <div className="stat-card-icon blue">📋</div>
          </div>
          <div className="stat-card-value">{stats?.my_tasks_count ?? 0}</div>
          <div className="stat-card-label">My Tasks</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/worklist?is_overdue=true')}>
          <div className="stat-card-header">
            <div className="stat-card-icon red">⚠️</div>
          </div>
          <div className="stat-card-value">{stats?.overdue_tasks ?? 0}</div>
          <div className="stat-card-label">Overdue Tasks</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/tasks')}>
          <div className="stat-card-header">
            <div className="stat-card-icon orange">📅</div>
          </div>
          <div className="stat-card-value">{stats?.tasks_due_today ?? 0}</div>
          <div className="stat-card-label">Due Today</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/tasks')}>
          <div className="stat-card-header">
            <div className="stat-card-icon green">✅</div>
          </div>
          <div className="stat-card-value">{stats?.tasks_completed_this_week ?? 0}</div>
          <div className="stat-card-label">Completed This Week</div>
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 24 }}>
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Upcoming Tasks</h3>
            <button className="btn btn-sm btn-secondary" onClick={() => navigate('/tasks')}>View All Tasks</button>
          </div>
          {tasks.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">📋</div>
              <div className="empty-state-title">No upcoming tasks</div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {tasks.map(task => (
                <div
                  key={task.id}
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: 12, background: 'var(--bg-tertiary)', borderRadius: 'var(--radius-md)', cursor: 'pointer' }}
                  onClick={() => navigate(`/tasks/${task.id}`)}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <span className={`pill pill-${task.priority}`}>{task.priority}</span>
                    <div>
                      <div style={{ fontWeight: 500 }}>{task.task_number} - {task.title}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{task.project?.name || 'No project'}</div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <span className={`pill pill-${task.status}`}>{task.status.replace('_', ' ')}</span>
                    {task.is_overdue && <span className="overdue-badge"><span className="overdue-dot" /> Overdue</span>}
                    <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>{formatDate(task.due_date)}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Recent Activity</h3>
          </div>
          {!stats?.recent_activity || stats.recent_activity.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">📜</div>
              <div className="empty-state-title">No recent activity</div>
            </div>
          ) : (
            <div className="activity-list">
              {stats.recent_activity.slice(0, 8).map((activity: ActivityLog) => (
                <div
                  key={activity.id}
                  className="activity-item"
                  style={{ cursor: 'pointer' }}
                  onClick={() => navigate(`/tasks/${activity.task_id}`)}
                >
                  <div className="avatar">{activity.user?.full_name?.charAt(0) || '?'}</div>
                  <div className="activity-content">
                    <div className="activity-text">
                      <strong>{activity.user?.full_name || 'Unknown'}</strong> {activity.action.replace('_', ' ')}
                      {activity.field_changed && ` ${activity.field_changed}`}
                    </div>
                    <div className="activity-time">{new Date(activity.created_at).toLocaleString()}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
      <div style={{ marginTop: 24, display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 24 }}>
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Tasks by Status</h3>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
            {stats?.tasks_by_status && Object.entries(stats.tasks_by_status).map(([status, count]) => (
              <div key={status} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 12px', background: 'var(--bg-tertiary)', borderRadius: 'var(--radius-md)' }}>
                <span className={`pill pill-${status}`}>{status.replace('_', ' ')}</span>
                <span style={{ fontWeight: 600 }}>{count}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Tasks by Priority</h3>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
            {stats?.tasks_by_priority && Object.entries(stats.tasks_by_priority).map(([priority, count]) => (
              <div key={priority} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 12px', background: 'var(--bg-tertiary)', borderRadius: 'var(--radius-md)' }}>
                <span className={`pill pill-${priority}`}>{priority}</span>
                <span style={{ fontWeight: 600 }}>{count}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}