import React, { useState, useEffect } from 'react';
import { BASE, get_dashboard_stats, get_recent_activity } from '../api-client';
import type { DashboardStatsResponse, RecentActivityResponse } from '../types';

const ACTION_LABELS: Record<string, string> = {
  status_changed: 'Status Changed',
  task_completed: 'Task Completed',
  task_created: 'Task Created',
  task_assigned: 'Task Assigned'
};

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null);
  const [activity, setActivity] = useState<RecentActivityResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      setError(null);
      try {
        const [statsData, activityData] = await Promise.all([
          get_dashboard_stats(),
          get_recent_activity({ limit: 10 })
        ]);
        setStats(statsData);
        setActivity(activityData);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  const formatTime = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    return `${days}d ago`;
  };

  if (loading) {
    return (
      <div className="dashboard-page">
        <div className="loading-spinner"><span className="loading-text">Loading...</span></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="dashboard-page">
        <div className="error-message">{error}</div>
      </div>
    );
  }

  return (
    <div className="dashboard-page">
      <div className="dashboard-header">
        <h1 className="dashboard-title">Dashboard</h1>
        <p className="dashboard-subtitle">Overview of your tasks and activity</p>
      </div>
      <div className="dashboard-stats-grid">
        <div className="dashboard-stat-card">
          <div className="dashboard-stat-icon tasks">
            <img src={`${BASE}/icons/svg-35.svg`} alt="Tasks" style={{ width: 24, height: 24 }} />
          </div>
          <div className="dashboard-stat-content">
            <span className="dashboard-stat-value">{stats?.total_tasks ?? 0}</span>
            <span className="dashboard-stat-label">Total Tasks</span>
          </div>
        </div>
        <div className="dashboard-stat-card">
          <div className="dashboard-stat-icon clients">
            <img src={`${BASE}/icons/svg-37.svg`} alt="Clients" style={{ width: 24, height: 24 }} />
          </div>
          <div className="dashboard-stat-content">
            <span className="dashboard-stat-value">{stats?.total_clients ?? 0}</span>
            <span className="dashboard-stat-label">Total Clients</span>
          </div>
        </div>
        <div className="dashboard-stat-card">
          <div className="dashboard-stat-icon projects">
            <img src={`${BASE}/icons/svg-85.svg`} alt="Projects" style={{ width: 24, height: 24 }} />
          </div>
          <div className="dashboard-stat-content">
            <span className="dashboard-stat-value">{stats?.total_projects ?? 0}</span>
            <span className="dashboard-stat-label">Total Projects</span>
          </div>
        </div>
        <div className="dashboard-stat-card">
          <div className="dashboard-stat-icon completion">
            <img src={`${BASE}/icons/svg-66.svg`} alt="Completion" style={{ width: 24, height: 24 }} />
          </div>
          <div className="dashboard-stat-content">
            <span className="dashboard-stat-value">{stats?.completion_rate?.toFixed(1) ?? 0}%</span>
            <span className="dashboard-stat-label">Completion Rate</span>
          </div>
        </div>
      </div>
      <div className="dashboard-content-grid">
        <div className="dashboard-section">
          <div className="dashboard-section-header">
            <h2 className="dashboard-section-title">Tasks by Status</h2>
          </div>
          <div className="dashboard-status-grid">
            <div className="dashboard-status-item">
              <div className="dashboard-status-dot review" />
              <span className="dashboard-status-label">Review</span>
              <span className="dashboard-status-count">{stats?.tasks_by_status?.review ?? 0}</span>
            </div>
            <div className="dashboard-status-item">
              <div className="dashboard-status-dot completed" />
              <span className="dashboard-status-label">Completed</span>
              <span className="dashboard-status-count">{stats?.tasks_by_status?.completed ?? 0}</span>
            </div>
            <div className="dashboard-status-item">
              <div className="dashboard-status-dot input_required" />
              <span className="dashboard-status-label">Input Required</span>
              <span className="dashboard-status-count">{stats?.tasks_by_status?.input_required ?? 0}</span>
            </div>
            <div className="dashboard-status-item">
              <div className="dashboard-status-dot approval" />
              <span className="dashboard-status-label">Approval</span>
              <span className="dashboard-status-count">{stats?.tasks_by_status?.approval ?? 0}</span>
            </div>
          </div>
        </div>
        <div className="dashboard-section">
          <div className="dashboard-section-header">
            <h2 className="dashboard-section-title">Tasks by Client</h2>
          </div>
          <div className="dashboard-client-list">
            {stats?.tasks_by_client?.length ? stats.tasks_by_client.slice(0, 5).map((client, idx) => (
              <div className="dashboard-client-item" key={client.client_id || idx}>
                <span className="dashboard-client-name">{client.client_name}</span>
                <span className="dashboard-client-count">{client.task_count} tasks</span>
              </div>
            )) : (
              <div className="empty-state">No client data available.</div>
            )}
          </div>
        </div>
      </div>
      <div className="dashboard-section full-width">
        <div className="dashboard-section-header">
          <h2 className="dashboard-section-title">Recent Activity</h2>
        </div>
        <div className="dashboard-activity-list">
          {activity?.activities?.length ? activity.activities.map(item => (
            <div className="dashboard-activity-item" key={item.id}>
              <div className="dashboard-activity-icon">
                <img src={`${BASE}/icons/svg-35.svg`} alt="Activity" style={{ width: 16, height: 16 }} />
              </div>
              <div className="dashboard-activity-content">
                <span className="dashboard-activity-action">{ACTION_LABELS[item.action] || item.action}</span>
                <span className="dashboard-activity-entity">{item.entity_name}</span>
                {item.old_value && item.new_value && (
                  <span className="dashboard-activity-change">{item.old_value} → {item.new_value}</span>
                )}
              </div>
              <span className="dashboard-activity-time">{formatTime(item.timestamp)}</span>
            </div>
          )) : (
            <div className="empty-state">No recent activity.</div>
          )}
        </div>
      </div>
    </div>
  );
}