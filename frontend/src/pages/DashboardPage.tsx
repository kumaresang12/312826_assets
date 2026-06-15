import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats, get_recent_activity } from '../api-client';
import type { DashboardStatsResponse, TaskActivityResponse } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null);
  const [activity, setActivity] = useState<TaskActivityResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      try {
        const [statsData, activityData] = await Promise.all([
          get_dashboard_stats(),
          get_recent_activity({ limit: 10 })
        ]);
        setStats(statsData);
        setActivity(activityData.items);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);
  if (loading) return <div className="loading-spinner"><div className="spinner"></div></div>;
  if (error) return <div className="toast error">{error}</div>;
  if (!stats) return null;
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">Overview of your tasks and activity</p>
        </div>
        <button className="btn btn-primary" onClick={() => navigate('/tasks')}>
          View All Tasks
        </button>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/tasks')}>
          <div className="stat-icon blue">📋</div>
          <div className="stat-value">{stats.total_tasks}</div>
          <div className="stat-label">Total Tasks</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/tasks?is_overdue=true')}>
          <div className="stat-icon red">⚠️</div>
          <div className="stat-value">{stats.overdue_tasks}</div>
          <div className="stat-label">Overdue</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/tasks')}>
          <div className="stat-icon yellow">📅</div>
          <div className="stat-value">{stats.due_this_week}</div>
          <div className="stat-label">Due This Week</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/tasks')}>
          <div className="stat-icon green">✓</div>
          <div className="stat-value">{stats.completed_this_week}</div>
          <div className="stat-label">Completed This Week</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/tasks')}>
          <div className="stat-icon purple">👤</div>
          <div className="stat-value">{stats.unassigned_tasks}</div>
          <div className="stat-label">Unassigned</div>
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Tasks by Status</h3>
          </div>
          <div className="card-body">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }} onClick={() => navigate('/tasks?status=todo')}>
                <span className="pill pill-todo">Todo</span>
                <span style={{ fontWeight: 600 }}>{stats.tasks_by_status.todo}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }} onClick={() => navigate('/tasks?status=in_progress')}>
                <span className="pill pill-in_progress">In Progress</span>
                <span style={{ fontWeight: 600 }}>{stats.tasks_by_status.in_progress}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }} onClick={() => navigate('/tasks?status=in_review')}>
                <span className="pill pill-in_review">In Review</span>
                <span style={{ fontWeight: 600 }}>{stats.tasks_by_status.in_review}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }} onClick={() => navigate('/tasks?status=blocked')}>
                <span className="pill pill-blocked">Blocked</span>
                <span style={{ fontWeight: 600 }}>{stats.tasks_by_status.blocked}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }} onClick={() => navigate('/tasks?status=completed')}>
                <span className="pill pill-completed">Completed</span>
                <span style={{ fontWeight: 600 }}>{stats.tasks_by_status.completed}</span>
              </div>
            </div>
          </div>
        </div>
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Tasks by Priority</h3>
          </div>
          <div className="card-body">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="pill pill-urgent">Urgent</span>
                <span style={{ fontWeight: 600 }}>{stats.tasks_by_priority.urgent}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="pill pill-high">High</span>
                <span style={{ fontWeight: 600 }}>{stats.tasks_by_priority.high}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="pill pill-medium">Medium</span>
                <span style={{ fontWeight: 600 }}>{stats.tasks_by_priority.medium}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="pill pill-low">Low</span>
                <span style={{ fontWeight: 600 }}>{stats.tasks_by_priority.low}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="card" style={{ marginTop: '24px' }}>
        <div className="card-header">
          <h3 className="card-title">Recent Activity</h3>
        </div>
        <div className="card-body">
          {activity.length === 0 ? (
            <div className="empty-state">
              <div className="empty-text">No recent activity</div>
            </div>
          ) : (
            <div className="activity-list">
              {activity.map(item => (
                <div key={item.id} className="activity-item" onClick={() => navigate(`/tasks/${item.task_id}`)} style={{ cursor: 'pointer' }}>
                  <div className="activity-icon">📝</div>
                  <div className="activity-content">
                    <div className="activity-text">
                      <span className="activity-actor">{item.actor_name}</span> {item.action.replace('_', ' ')}
                      {item.field_changed && ` ${item.field_changed}`}
                      {item.new_value && ` to "${item.new_value}"`}
                    </div>
                    <div className="activity-time">{new Date(item.created_at).toLocaleString()}</div>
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