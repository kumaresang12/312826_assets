import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats, get_my_tasks, get_overdue_tasks, get_recent_activity } from '../api-client';
import type { DashboardStatsResponse, TaskResponse, ActivityResponse } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null);
  const [myTasks, setMyTasks] = useState<TaskResponse[]>([]);
  const [overdueTasks, setOverdueTasks] = useState<TaskResponse[]>([]);
  const [activity, setActivity] = useState<ActivityResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [statsData, myTasksData, overdueData, activityData] = await Promise.all([
        get_dashboard_stats(),
        get_my_tasks(5),
        get_overdue_tasks(5),
        get_recent_activity(10)
      ]);
      setStats(statsData);
      setMyTasks(myTasksData.data);
      setOverdueTasks(overdueData.data);
      setActivity(activityData.data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData();
  }, []);
  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };
  const getStatusClass = (status: string) => {
    return `pill pill-${status.toLowerCase().replace('_', '-')}`;
  };
  const getPriorityClass = (priority: string) => {
    return `pill pill-${priority.toLowerCase()}`;
  };
  if (loading) {
    return (
      <div className="loading-spinner">
        <div className="spinner" />
      </div>
    );
  }
  if (error) {
    return (
      <div className="empty-state">
        <div className="empty-state-icon">⚠️</div>
        <div className="empty-state-title">Failed to load dashboard</div>
        <div className="empty-state-text">{error}</div>
        <button className="btn btn-primary" onClick={loadData}>Retry</button>
      </div>
    );
  }
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">Overview of your tasks and projects</p>
        </div>
        <button className="btn btn-secondary" onClick={loadData}>
          🔄 Refresh
        </button>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/tasks')}>
          <div className="stat-card-icon primary">📋</div>
          <div className="stat-card-value">{stats?.total_tasks ?? 0}</div>
          <div className="stat-card-label">Total Tasks</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/tasks?status=OPEN')}>
          <div className="stat-card-icon info">📬</div>
          <div className="stat-card-value">{stats?.open_tasks ?? 0}</div>
          <div className="stat-card-label">Open Tasks</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/tasks?status=IN_PROGRESS')}>
          <div className="stat-card-icon warning">⏳</div>
          <div className="stat-card-value">{stats?.in_progress_tasks ?? 0}</div>
          <div className="stat-card-label">In Progress</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/tasks?status=COMPLETED')}>
          <div className="stat-card-icon success">✅</div>
          <div className="stat-card-value">{stats?.completed_tasks ?? 0}</div>
          <div className="stat-card-label">Completed</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/tasks')}>
          <div className="stat-card-icon danger">🚨</div>
          <div className="stat-card-value">{stats?.overdue_tasks ?? 0}</div>
          <div className="stat-card-label">Overdue</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-icon primary">📈</div>
          <div className="stat-card-value">{(stats?.completion_rate ?? 0).toFixed(1)}%</div>
          <div className="stat-card-label">Completion Rate</div>
        </div>
      </div>
      <div className="detail-grid">
        <div className="detail-main">
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">My Tasks</h3>
              <button className="btn btn-ghost btn-sm" onClick={() => navigate('/tasks')}>
                View All →
              </button>
            </div>
            <div className="card-body" style={{ padding: 0 }}>
              {myTasks.length === 0 ? (
                <div className="empty-state" style={{ padding: '40px' }}>
                  <div className="empty-state-text">No tasks assigned to you</div>
                </div>
              ) : (
                myTasks.map(task => (
                  <div
                    key={task.id}
                    className="activity-item"
                    onClick={() => navigate(`/tasks/${task.id}`)}
                    style={{ padding: '16px 24px' }}
                  >
                    <div className="activity-content">
                      <div className="activity-title">{task.title}</div>
                      <div className="flex gap-2 mt-4">
                        <span className={getStatusClass(task.status)}>{task.status}</span>
                        <span className={getPriorityClass(task.priority)}>{task.priority}</span>
                        {task.is_overdue && <span className="pill pill-cancelled">OVERDUE</span>}
                      </div>
                    </div>
                    {task.due_date && (
                      <div className={`activity-time ${task.is_overdue ? 'overdue-text' : ''}`}>
                        Due {formatDate(task.due_date)}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Overdue Tasks</h3>
            </div>
            <div className="card-body" style={{ padding: 0 }}>
              {overdueTasks.length === 0 ? (
                <div className="empty-state" style={{ padding: '40px' }}>
                  <div className="empty-state-text">No overdue tasks 🎉</div>
                </div>
              ) : (
                overdueTasks.map(task => (
                  <div
                    key={task.id}
                    className="activity-item"
                    onClick={() => navigate(`/tasks/${task.id}`)}
                    style={{ padding: '16px 24px' }}
                  >
                    <div className="activity-content">
                      <div className="activity-title overdue-text">{task.title}</div>
                      <div className="flex gap-2 mt-4">
                        <span className={getStatusClass(task.status)}>{task.status}</span>
                        <span className={getPriorityClass(task.priority)}>{task.priority}</span>
                      </div>
                    </div>
                    {task.due_date && (
                      <div className="activity-time overdue-text">
                        Due {formatDate(task.due_date)}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
        <div className="detail-sidebar">
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Tasks by Priority</h3>
            </div>
            <div className="card-body">
              <div className="detail-field">
                <span className="detail-field-label">🔵 Low</span>
                <span className="detail-field-value">{stats?.tasks_by_priority?.LOW ?? 0}</span>
              </div>
              <div className="detail-field">
                <span className="detail-field-label">🟢 Medium</span>
                <span className="detail-field-value">{stats?.tasks_by_priority?.MEDIUM ?? 0}</span>
              </div>
              <div className="detail-field">
                <span className="detail-field-label">🟠 High</span>
                <span className="detail-field-value">{stats?.tasks_by_priority?.HIGH ?? 0}</span>
              </div>
              <div className="detail-field">
                <span className="detail-field-label">🔴 Urgent</span>
                <span className="detail-field-value">{stats?.tasks_by_priority?.URGENT ?? 0}</span>
              </div>
            </div>
          </div>
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Recent Activity</h3>
            </div>
            <div className="card-body" style={{ padding: 0 }}>
              {activity.length === 0 ? (
                <div className="empty-state" style={{ padding: '40px' }}>
                  <div className="empty-state-text">No recent activity</div>
                </div>
              ) : (
                activity.map(item => (
                  <div
                    key={item.id}
                    className="activity-item"
                    onClick={() => navigate(`/tasks/${item.task_id}`)}
                    style={{ padding: '12px 24px' }}
                  >
                    <div className="avatar avatar-sm">
                      {item.user?.name?.charAt(0) ?? '?'}
                    </div>
                    <div className="activity-content">
                      <div className="activity-desc">{item.description}</div>
                      <div className="activity-time">{formatDate(item.created_at)}</div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}