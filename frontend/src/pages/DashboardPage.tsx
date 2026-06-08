import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats, get_recent_activity } from '../api-client';
import type { DashboardStats, ActivityItem } from '../types';
const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      try {
        const [statsData, activityData] = await Promise.all([
          get_dashboard_stats(),
          get_recent_activity(10),
        ]);
        setStats(statsData);
        setActivities(activityData.items);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);
  if (loading) return <div className="loading-screen">Loading dashboard...</div>;
  if (error) return <div className="error-state"><span>{error}</span></div>;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <p className="page-subtitle">Overview of your tasks and projects</p>
      </div>
      {stats && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', marginBottom: '24px' }}>
          <div style={{ background: 'white', padding: '20px', borderRadius: '12px', border: '1px solid var(--color-text-secondary)', cursor: 'pointer' }} onClick={() => navigate('/worklist?status=pending')}>
            <div style={{ fontSize: '32px', fontWeight: 600, color: 'var(--color-secondary)' }}>{stats.pending_tasks}</div>
            <div style={{ color: 'var(--color-primary)' }}>Pending Tasks</div>
          </div>
          <div style={{ background: 'white', padding: '20px', borderRadius: '12px', border: '1px solid var(--color-text-secondary)' }}>
            <div style={{ fontSize: '32px', fontWeight: 600, color: 'var(--color-surface)' }}>{stats.completed_tasks_today}</div>
            <div style={{ color: 'var(--color-primary)' }}>Completed Today</div>
          </div>
          <div style={{ background: 'white', padding: '20px', borderRadius: '12px', border: '1px solid var(--color-text-secondary)', cursor: 'pointer' }} onClick={() => navigate('/projects?status=active')}>
            <div style={{ fontSize: '32px', fontWeight: 600, color: 'var(--color-secondary)' }}>{stats.active_projects}</div>
            <div style={{ color: 'var(--color-primary)' }}>Active Projects</div>
          </div>
          <div style={{ background: 'white', padding: '20px', borderRadius: '12px', border: '1px solid var(--color-text-secondary)' }}>
            <div style={{ fontSize: '32px', fontWeight: 600, color: 'var(--color-secondary)' }}>{stats.total_tasks}</div>
            <div style={{ color: 'var(--color-primary)' }}>Total Tasks</div>
          </div>
        </div>
      )}
      <h2 style={{ marginBottom: '16px', fontSize: '18px', fontWeight: 500 }}>Recent Activity</h2>
      <div style={{ background: 'white', borderRadius: '12px', border: '1px solid var(--color-text-secondary)' }}>
        {activities.length === 0 ? (
          <div className="empty-state">No recent activity</div>
        ) : (
          activities.map(item => (
            <div key={item.id} style={{ padding: '16px', borderBottom: '1px solid var(--color-text-secondary)', cursor: 'pointer' }} onClick={() => navigate(item.entity_type === 'project' ? `/projects/${item.entity_id}` : '/worklist')}>
              <div style={{ fontWeight: 500 }}>{item.entity_name}</div>
              <div style={{ color: 'var(--color-primary)', fontSize: '13px' }}>{item.description}</div>
              <div style={{ color: 'var(--color-primary)', fontSize: '12px', marginTop: '4px' }}>{new Date(item.timestamp).toLocaleString()}</div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
export default DashboardPage;