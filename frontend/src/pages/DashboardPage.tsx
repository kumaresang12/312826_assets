import React, { useState, useEffect } from 'react';
import { BASE, get_dashboard_stats, get_recent_activity } from '../api-client';
import type { DashboardStatsResponse, RecentActivityResponse, ActivityItem } from '../types';
export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null);
  const [activity, setActivity] = useState<RecentActivityResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        const [statsRes, activityRes] = await Promise.all([
          get_dashboard_stats(),
          get_recent_activity(10)
        ]);
        setStats(statsRes);
        setActivity(activityRes);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);
  const formatTimestamp = (ts: string) => {
    const date = new Date(ts);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  };
  if (loading) {
    return (
      <>
        <div className="page-header">
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">Overview of your tasks and projects</p>
        </div>
        <div className="dashboard-grid">
          {[1, 2, 3, 4, 5, 6].map(i => (
            <div key={i} className="stat-card">
              <div className="loading-skeleton" style={{ height: 20, width: '60%', marginBottom: 8 }} />
              <div className="loading-skeleton" style={{ height: 32, width: '40%' }} />
            </div>
          ))}
        </div>
      </>
    );
  }
  if (error) {
    return (
      <>
        <div className="page-header">
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">Overview of your tasks and projects</p>
        </div>
        <div className="error-state">Error loading dashboard: {error}</div>
      </>
    );
  }
  return (
    <>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <p className="page-subtitle">Overview of your tasks and projects</p>
      </div>
      <div className="dashboard-grid">
        <div className="stat-card">
          <span className="stat-label">Total Tasks</span>
          <span className="stat-value">{stats?.total_tasks ?? 0}</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Pending Tasks</span>
          <span className="stat-value stat-pending">{stats?.pending_tasks ?? 0}</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Completed Tasks</span>
          <span className="stat-value stat-completed">{stats?.completed_tasks ?? 0}</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Total Projects</span>
          <span className="stat-value">{stats?.total_projects ?? 0}</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Active Projects</span>
          <span className="stat-value stat-active">{stats?.active_projects ?? 0}</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Total Clients</span>
          <span className="stat-value">{stats?.total_clients ?? 0}</span>
        </div>
      </div>
      {stats?.tasks_by_type && (
        <div className="dashboard-section">
          <h2 className="section-title">Tasks by Type</h2>
          <div className="task-type-grid">
            <div className="task-type-card review">
              <span className="task-type-label">Review</span>
              <span className="task-type-value">{stats.tasks_by_type.review ?? 0}</span>
            </div>
            <div className="task-type-card approval">
              <span className="task-type-label">Approval</span>
              <span className="task-type-value">{stats.tasks_by_type.approval ?? 0}</span>
            </div>
            <div className="task-type-card input-required">
              <span className="task-type-label">Input Required</span>
              <span className="task-type-value">{stats.tasks_by_type.input_required ?? 0}</span>
            </div>
          </div>
        </div>
      )}
      {activity && activity.items.length > 0 && (
        <div className="dashboard-section">
          <h2 className="section-title">Recent Activity</h2>
          <div className="activity-list">
            {activity.items.map((item: ActivityItem) => (
              <div key={item.id} className="activity-item">
                <div className="activity-icon">
                  <img src={`${BASE}/icons/svg-25.svg`} alt="activity" style={{ width: 16, height: 16 }} />
                </div>
                <div className="activity-content">
                  <span className="activity-description">{item.description}</span>
                  <span className="activity-timestamp">{formatTimestamp(item.timestamp)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );
}