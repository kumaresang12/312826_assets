import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats, get_recent_activity } from '../api-client';
import type { DashboardStatsResponse, ActivityItem } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null);
  const [activity, setActivity] = useState<ActivityItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      try {
        const [s, a] = await Promise.all([get_dashboard_stats(), get_recent_activity(10)]);
        setStats(s);
        setActivity(a.items);
      } catch (e) { setToast((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, []);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 4000); return () => clearTimeout(t); } }, [toast]);
  if (loading) return <div className="loading-spinner"><div className="spinner" /></div>;
  const statCards = [
    { label: 'Total Tasks', value: stats?.total_tasks ?? 0, color: '#3B82F6', onClick: () => navigate('/tasks') },
    { label: 'Pending', value: stats?.pending_tasks ?? 0, color: '#6B7280', onClick: () => navigate('/tasks?status=pending') },
    { label: 'In Progress', value: stats?.in_progress_tasks ?? 0, color: '#3B82F6', onClick: () => navigate('/tasks?status=in_progress') },
    { label: 'Completed', value: stats?.completed_tasks ?? 0, color: '#10B981', onClick: () => navigate('/tasks?status=completed') },
    { label: 'Overdue', value: stats?.overdue_tasks ?? 0, color: '#EF4444', onClick: () => navigate('/tasks?is_overdue=true') },
    { label: 'Due Today', value: stats?.tasks_due_today ?? 0, color: '#F59E0B', onClick: () => navigate('/tasks') },
    { label: 'Due This Week', value: stats?.tasks_due_this_week ?? 0, color: '#8B5CF6', onClick: () => navigate('/tasks') },
    { label: 'Completion Rate', value: `${(stats?.completion_rate ?? 0).toFixed(1)}%`, color: '#10B981', onClick: () => {} },
  ];
  const formatTime = (dateStr: string) => {
    const d = new Date(dateStr);
    const now = new Date();
    const diff = (now.getTime() - d.getTime()) / 1000;
    if (diff < 60) return 'Just now';
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    return d.toLocaleDateString();
  };
  const getActionIcon = (action: string) => {
    switch (action) {
      case 'created': return '➕';
      case 'updated': return '✏️';
      case 'status_changed': return '🔄';
      case 'assigned': return '👤';
      case 'commented': return '💬';
      case 'completed': return '✅';
      default: return '📋';
    }
  };
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">Overview of your worklist</p>
        </div>
      </div>
      <div className="stats-grid">
        {statCards.map((card, i) => (
          <div key={i} className="stat-card" onClick={card.onClick}>
            <div className="stat-icon" style={{ background: `${card.color}20`, color: card.color }}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
              </svg>
            </div>
            <div className="stat-value">{card.value}</div>
            <div className="stat-label">{card.label}</div>
          </div>
        ))}
      </div>
      <div className="card">
        <h2 style={{ marginBottom: 20, fontSize: '1.25rem', fontWeight: 600 }}>Recent Activity</h2>
        {activity.length === 0 ? (
          <div className="empty-state">
            <p>No recent activity</p>
          </div>
        ) : (
          <div className="activity-list">
            {activity.map(item => (
              <div key={item.id} className="activity-item" onClick={() => navigate(`/tasks/${item.task_id}`)}>
                <div className="avatar">
                  {item.user?.avatar_url ? <img src={item.user.avatar_url} alt="" /> : (item.user?.full_name?.charAt(0) || '?')}
                </div>
                <div className="activity-content">
                  <div className="activity-title">
                    <span style={{ marginRight: 8 }}>{getActionIcon(item.action)}</span>
                    <strong>{item.user?.full_name || 'Unknown'}</strong> {item.action.replace('_', ' ')} <em>{item.task_title}</em>
                  </div>
                  <div className="activity-meta">{item.details} · {formatTime(item.created_at)}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      {toast && <div className={`toast ${toast.includes('Error') ? 'error' : 'success'}`}>{toast}</div>}
    </div>
  );
}