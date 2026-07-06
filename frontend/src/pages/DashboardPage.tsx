import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { BASE } from '../api-client';

interface DashboardStats {
  review_count: number;
  approval_count: number;
  input_required_count: number;
  completed_count: number;
  overdue_count: number;
}

interface ActivityItem {
  id: string;
  type: 'task_completed' | 'project_updated' | 'comment_added';
  description: string;
  timestamp: string;
  entity_type: 'task' | 'project';
  entity_id: string;
}

const MOCK_STATS: DashboardStats = {
  review_count: 5,
  approval_count: 3,
  input_required_count: 4,
  completed_count: 8,
  overdue_count: 2,
};

const MOCK_ACTIVITY: ActivityItem[] = [
  { id: 'a1', type: 'task_completed', description: 'Profile and Insights task completed', timestamp: '2 hours ago', entity_type: 'task', entity_id: 't1' },
  { id: 'a2', type: 'project_updated', description: 'Technology Reinvention project updated', timestamp: '4 hours ago', entity_type: 'project', entity_id: 'p1' },
  { id: 'a3', type: 'comment_added', description: 'New comment on SAP S/4HANA Enhancement', timestamp: '1 day ago', entity_type: 'project', entity_id: 'p2' },
  { id: 'a4', type: 'task_completed', description: 'Feedback Phase / Analysis completed', timestamp: '2 days ago', entity_type: 'task', entity_id: 't4' },
];

export default function DashboardPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [activity, setActivity] = useState<ActivityItem[]>([]);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        await new Promise(r => setTimeout(r, 300));
        setStats(MOCK_STATS);
        setActivity(MOCK_ACTIVITY);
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
            <span className="stat-value">{stats?.review_count || 0}</span>
            <span className="stat-label">Review</span>
          </div>
        </button>
        <button className="dashboard-stat-card stat-approval" onClick={() => handleStatClick('Approval')}>
          <div className="stat-icon-wrapper stat-icon-approval">
            <img src={`${BASE}/icons/svg-dashboard-approval.svg`} alt="approval" style={{ width: '24px', height: '24px' }} />
          </div>
          <div className="stat-content">
            <span className="stat-value">{stats?.approval_count || 0}</span>
            <span className="stat-label">Approval</span>
          </div>
        </button>
        <button className="dashboard-stat-card stat-input" onClick={() => handleStatClick('Input Required')}>
          <div className="stat-icon-wrapper stat-icon-input">
            <img src={`${BASE}/icons/svg-dashboard-input.svg`} alt="input" style={{ width: '24px', height: '24px' }} />
          </div>
          <div className="stat-content">
            <span className="stat-value">{stats?.input_required_count || 0}</span>
            <span className="stat-label">Input Required</span>
          </div>
        </button>
        <button className="dashboard-stat-card stat-completed" onClick={() => handleStatClick('Completed')}>
          <div className="stat-icon-wrapper stat-icon-completed">
            <img src={`${BASE}/icons/svg-dashboard-completed.svg`} alt="completed" style={{ width: '24px', height: '24px' }} />
          </div>
          <div className="stat-content">
            <span className="stat-value">{stats?.completed_count || 0}</span>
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
              <span className="overdue-count">{stats?.overdue_count || 0}</span>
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
                  <span className="activity-description">{item.description}</span>
                  <span className="activity-time">{item.timestamp}</span>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}