import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStatsResponse, AuditLogEntry } from '../types';

const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null);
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

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const minutes = Math.floor(diff / 60000);
    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    return date.toLocaleDateString();
  };

  const getActionText = (entry: AuditLogEntry) => {
    switch (entry.action) {
      case 'CREATED': return 'Task created';
      case 'UPDATED': return `Updated ${entry.field_name || 'task'}`;
      case 'DELETED': return 'Task deleted';
      case 'STATUS_CHANGED': return `Status changed to ${entry.new_value}`;
      case 'ASSIGNED': return `Assigned to team member`;
      case 'UNASSIGNED': return 'Task unassigned';
      default: return entry.action;
    }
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
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="stat-card">
              <div className="skeleton" style={{ width: 48, height: 48, borderRadius: 10, marginBottom: 16 }} />
              <div className="skeleton" style={{ width: 60, height: 32, marginBottom: 8 }} />
              <div className="skeleton" style={{ width: 100, height: 16 }} />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div>
        <div className="page-header">
          <div>
            <h1 className="page-title">Dashboard</h1>
            <p className="page-subtitle">Overview of your task management</p>
          </div>
        </div>
        <div className="card">
          <div className="card-body">
            <div className="empty-state">
              <div className="empty-state-icon" style={{ background: 'var(--color-danger-muted)' }}>
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="var(--color-danger)" strokeWidth="2">
                  <circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" />
                </svg>
              </div>
              <h3 className="empty-state-title">Failed to load dashboard</h3>
              <p className="empty-state-text">{error}</p>
              <button className="btn btn-primary" onClick={loadStats}>Retry</button>
            </div>
          </div>
        </div>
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
        <button className="btn btn-secondary" onClick={loadStats}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M23 4v6h-6" /><path d="M1 20v-6h6" /><path d="M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15" />
          </svg>
          Refresh
        </button>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/tasks?status=TO_DO')}>
          <div className="stat-card-icon todo">📋</div>
          <div className="stat-card-value">{stats?.tasks_by_status.TO_DO || 0}</div>
          <div className="stat-card-label">To Do</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/tasks?status=IN_PROGRESS')}>
          <div className="stat-card-icon progress">⚡</div>
          <div className="stat-card-value">{stats?.tasks_by_status.IN_PROGRESS || 0}</div>
          <div className="stat-card-label">In Progress</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/tasks?status=DONE')}>
          <div className="stat-card-icon done">✓</div>
          <div className="stat-card-value">{stats?.tasks_by_status.DONE || 0}</div>
          <div className="stat-card-label">Completed</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/tasks?priority=HIGH')}>
          <div className="stat-card-icon high">🔥</div>
          <div className="stat-card-value">{stats?.tasks_by_priority.HIGH || 0}</div>
          <div className="stat-card-label">High Priority</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/tasks?assignee_id=unassigned')}>
          <div className="stat-card-icon unassigned">👤</div>
          <div className="stat-card-value">{stats?.unassigned_tasks || 0}</div>
          <div className="stat-card-label">Unassigned</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/tasks')}>
          <div className="stat-card-icon" style={{ background: 'var(--color-accent-muted)', color: 'var(--color-accent)' }}>📊</div>
          <div className="stat-card-value">{stats?.total_tasks || 0}</div>
          <div className="stat-card-label">Total Tasks</div>
        </div>
      </div>
      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Tasks by Priority</h3>
          </div>
          <div className="card-body">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <span className="pill pill-high">HIGH</span>
                  <span style={{ color: 'var(--color-text-secondary)' }}>High Priority</span>
                </div>
                <span style={{ fontWeight: 600 }}>{stats?.tasks_by_priority.HIGH || 0}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <span className="pill pill-medium">MEDIUM</span>
                  <span style={{ color: 'var(--color-text-secondary)' }}>Medium Priority</span>
                </div>
                <span style={{ fontWeight: 600 }}>{stats?.tasks_by_priority.MEDIUM || 0}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <span className="pill pill-low">LOW</span>
                  <span style={{ color: 'var(--color-text-secondary)' }}>Low Priority</span>
                </div>
                <span style={{ fontWeight: 600 }}>{stats?.tasks_by_priority.LOW || 0}</span>
              </div>
            </div>
          </div>
        </div>
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Today's Activity</h3>
          </div>
          <div className="card-body">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--color-text-secondary)' }}>Tasks Created</span>
                <span style={{ fontWeight: 600, color: 'var(--color-success)' }}>+{stats?.tasks_created_today || 0}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--color-text-secondary)' }}>Tasks Completed</span>
                <span style={{ fontWeight: 600, color: 'var(--color-info)' }}>{stats?.tasks_completed_today || 0}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="card" style={{ marginTop: 24 }}>
        <div className="card-header">
          <h3 className="card-title">Recent Activity</h3>
        </div>
        <div className="card-body" style={{ padding: 0 }}>
          {stats?.recent_activity && stats.recent_activity.length > 0 ? (
            <div className="activity-list" style={{ padding: '0 24px' }}>
              {stats.recent_activity.map((entry) => (
                <div key={entry.id} className="activity-item" onClick={() => navigate(`/tasks/${entry.task_id}`)}>
                  <div className="activity-icon">
                    {entry.action === 'CREATED' && '➕'}
                    {entry.action === 'UPDATED' && '✏️'}
                    {entry.action === 'DELETED' && '🗑️'}
                    {entry.action === 'STATUS_CHANGED' && '🔄'}
                    {entry.action === 'ASSIGNED' && '👤'}
                    {entry.action === 'UNASSIGNED' && '👥'}
                  </div>
                  <div className="activity-content">
                    <div className="activity-text">{getActionText(entry)}</div>
                    <div className="activity-time">{formatDate(entry.changed_at)}</div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <p className="empty-state-text">No recent activity</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default DashboardPage;