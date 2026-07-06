import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { BASE } from '../api-client';
import type { DashboardStatsResponse, ActivityListResponse, ActivityItem } from '../types';

const MOCK_STATS: DashboardStatsResponse = {
  total_tasks: 20,
  tasks_by_status: [
    { status: 'Review', count: 5 },
    { status: 'Approval', count: 3 },
    { status: 'Input Required', count: 4 },
    { status: 'Completed', count: 8 },
  ],
  overdue_tasks: 2,
  tasks_due_today: 3,
  tasks_completed_this_week: 8,
  clients_count: 5,
  projects_count: 8,
};

const MOCK_ACTIVITY: ActivityListResponse = {
  activities: [
    { id: 'a1', action: 'completed', entity_type: 'task', entity_id: 't1', entity_name: 'Profile and Insights task', project_name: 'Technology Reinvention', client_name: 'Blue Wave', timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString() },
    { id: 'a2', action: 'updated', entity_type: 'project', entity_id: 'p1', entity_name: 'Technology Reinvention project', project_name: null, client_name: 'Blue Wave', timestamp: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString() },
    { id: 'a3', action: 'commented', entity_type: 'project', entity_id: 'p2', entity_name: 'SAP S/4HANA Enhancement', project_name: null, client_name: 'Blue Wave', timestamp: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString() },
    { id: 'a4', action: 'completed', entity_type: 'task', entity_id: 't4', entity_name: 'Feedback Phase / Analysis', project_name: 'SAP S/4HANA Enhancement', client_name: 'Blue Wave', timestamp: new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString() },
  ],
};

function formatTimestamp(timestamp: string): string {
  const date = new Date(timestamp);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  if (diffHours < 1) return 'Just now';
  if (diffHours < 24) return `${diffHours} hours ago`;
  if (diffDays === 1) return '1 day ago';
  return `${diffDays} days ago`;
}

function getActionText(action: ActivityItem['action']): string {
  switch (action) {
    case 'completed': return 'completed';
    case 'assigned': return 'assigned';
    case 'updated': return 'updated';
    case 'created': return 'created';
    case 'commented': return 'commented on';
    default: return action;
  }
}

export default function DashboardPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null);
  const [activity, setActivity] = useState<ActivityItem[]>([]);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        await new Promise(r => setTimeout(r, 300));
        setStats(MOCK_STATS);
        setActivity(MOCK_ACTIVITY.activities);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  const handleStatClick = (status: string) => {
    navigate(`/worklist?status=${encodeURIComponent(status)}`);
  };

  const handleActivityClick = (item: ActivityItem) => {
    if (item.entity_type === 'project') {
      navigate(`/projects/${item.entity_id}`);
    } else {
      navigate('/worklist');
    }
  };

  const getStatByStatus = (status: string): number => {
    const found = stats?.tasks_by_status.find(s => s.status === status);
    return found?.count || 0;
  };

  if (loading) {
    return (
      <div className="page-container">
        <div className="page-header">
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">Welcome back! Here's your task overview</p>
        </div>
        <div style={{ padding: '40px', textAlign: 'center', color: 'var(--color-primary)' }}>Loading...</div>
      </div>
    );
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <p className="page-subtitle">Welcome back! Here's your task overview</p>
      </div>
      <div className="dashboard-stats-grid">
        <button className="dashboard-stat-card stat-review" onClick={() => handleStatClick('Review')}>
          <div className="stat-icon-wrapper stat-icon-review">
            <img src={`${BASE}/icons/svg-dashboard-review.svg`} alt="review" style={{ width: '24px', height: '24px' }} />
          </div>
          <div className="stat-content">
            <span className="stat-value">{getStatByStatus('Review')}</span>
            <span className="stat-label">Review</span>
          </div>
        </button>
        <button className="dashboard-stat-card stat-approval" onClick={() => handleStatClick('Approval')}>
          <div className="stat-icon-wrapper stat-icon-approval">
            <img src={`${BASE}/icons/svg-dashboard-approval.svg`} alt="approval" style={{ width: '24px', height: '24px' }} />
          </div>
          <div className="stat-content">
            <span className="stat-value">{getStatByStatus('Approval')}</span>
            <span className="stat-label">Approval</span>
          </div>
        </button>
        <button className="dashboard-stat-card stat-input" onClick={() => handleStatClick('Input Required')}>
          <div className="stat-icon-wrapper stat-icon-input">
            <img src={`${BASE}/icons/svg-dashboard-input.svg`} alt="input" style={{ width: '24px', height: '24px' }} />
          </div>
          <div className="stat-content">
            <span className="stat-value">{getStatByStatus('Input Required')}</span>
            <span className="stat-label">Input Required</span>
          </div>
        </button>
        <button className="dashboard-stat-card stat-completed" onClick={() => handleStatClick('Completed')}>
          <div className="stat-icon-wrapper stat-icon-completed">
            <img src={`${BASE}/icons/svg-dashboard-completed.svg`} alt="completed" style={{ width: '24px', height: '24px' }} />
          </div>
          <div className="stat-content">
            <span className="stat-value">{getStatByStatus('Completed')}</span>
            <span className="stat-label">Completed</span>
          </div>
        </button>
      </div>
      <div className="dashboard-sections">
        <div className="dashboard-section">
          <div className="section-header">
            <h2 className="section-title">Overdue Tasks</h2>
            <button className="section-link" onClick={() => navigate('/worklist')}>
              View All
            </button>
          </div>
          <div className="overdue-card" onClick={() => navigate('/worklist')}>
            <div className="overdue-icon">
              <img src={`${BASE}/icons/svg-dashboard-overdue.svg`} alt="overdue" style={{ width: '20px', height: '20px' }} />
            </div>
            <div className="overdue-content">
              <span className="overdue-count">{stats?.overdue_tasks || 0}</span>
              <span className="overdue-label">tasks are overdue</span>
            </div>
          </div>
        </div>
        <div className="dashboard-section">
          <div className="section-header">
            <h2 className="section-title">Recent Activity</h2>
            <button className="section-link" onClick={() => navigate('/worklist')}>
              View All Activity
            </button>
          </div>
          <div className="activity-list">
            {activity.map(item => (
              <button key={item.id} className="activity-item" onClick={() => handleActivityClick(item)}>
                <div className="activity-icon">
                  <img src={`${BASE}/icons/svg-dashboard-activity.svg`} alt="activity" style={{ width: '16px', height: '16px' }} />
                </div>
                <div className="activity-content">
                  <span className="activity-description">{item.entity_name} {getActionText(item.action)}</span>
                  <span className="activity-time">{formatTimestamp(item.timestamp)}</span>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}