import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats, get_recent_activity } from '../api-client';
import type { DashboardStats, AuditLog } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [activity, setActivity] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      try {
        const [statsData, activityData] = await Promise.all([
          get_dashboard_stats(),
          get_recent_activity(10)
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
  const formatTime = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const hours = Math.floor(diff / (1000 * 60 * 60));
    if (hours < 1) return 'Just now';
    if (hours < 24) return `${hours}h ago`;
    return date.toLocaleDateString();
  };
  const getEventColor = (type: string) => {
    const colors: Record<string, string> = {
      email_created: '#dbeafe',
      email_approved: '#dcfce7',
      email_rejected: '#fee2e2',
      email_sent: '#dcfce7',
      email_failed: '#fee2e2',
      template_created: '#dbeafe',
      template_updated: '#ffedd5',
      candidate_updated: '#f3e8ff',
      exception_triggered: '#ffedd5'
    };
    return colors[type] || '#f1f5f9';
  };
  const handleActivityClick = (log: AuditLog) => {
    const routes: Record<string, string> = {
      rejection_email: '/rejection-emails',
      email_template: '/email-templates',
      candidate: '/candidates'
    };
    const base = routes[log.entity_type];
    if (base) navigate(`${base}/${log.entity_id}`);
  };
  if (loading) return <div className="loading"><div className="spinner"></div></div>;
  if (error) return <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>;
  if (!stats) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/rejection-emails?status=pending')}>
          <div className="stat-label">Pending</div>
          <div className="stat-value warning">{stats.total_pending}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/rejection-emails?status=in_review')}>
          <div className="stat-label">In Review</div>
          <div className="stat-value info">{stats.total_in_review}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/rejection-emails?status=sent')}>
          <div className="stat-label">Sent Today</div>
          <div className="stat-value success">{stats.total_sent_today}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/rejection-emails?status=failed')}>
          <div className="stat-label">Failed</div>
          <div className="stat-value danger">{stats.total_failed}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/rejection-emails?sla_status=on_track')}>
          <div className="stat-label">SLA On Track</div>
          <div className="stat-value success">{stats.sla_on_track}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/rejection-emails?sla_status=at_risk')}>
          <div className="stat-label">SLA At Risk</div>
          <div className="stat-value warning">{stats.sla_at_risk}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/rejection-emails?sla_status=breached')}>
          <div className="stat-label">SLA Breached</div>
          <div className="stat-value danger">{stats.sla_breached}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Automation Rate</div>
          <div className="stat-value info">{(stats.automation_rate * 100).toFixed(1)}%</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Avg Time to Rejection</div>
          <div className="stat-value">{stats.avg_time_to_rejection_hours.toFixed(1)}h</div>
        </div>
      </div>
      <div className="card">
        <h2 style={{ marginBottom: '1rem' }}>Recent Activity</h2>
        {activity.length === 0 ? (
          <div className="empty-state">No recent activity</div>
        ) : (
          <ul className="activity-list">
            {activity.map(log => (
              <li key={log.id} className="activity-item" onClick={() => handleActivityClick(log)}>
                <div className="activity-icon" style={{ background: getEventColor(log.event_type) }}>
                  {log.event_type.includes('email') ? '📧' : log.event_type.includes('template') ? '📝' : '👤'}
                </div>
                <div className="activity-content">
                  <div className="activity-title">{log.event_type.replace(/_/g, ' ')}</div>
                  <div className="activity-desc">{log.description}</div>
                </div>
                <div className="activity-time">{formatTime(log.created_at)}</div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}