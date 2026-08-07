import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStats } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const loadStats = async () => {
    setLoading(true);
    try {
      const data = await get_dashboard_stats();
      setStats(data);
      setError(null);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadStats(); }, []);
  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="card"><p className="text-danger">{error}</p></div>;
  if (!stats) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Compliance Dashboard</h1>
        <button className="btn btn-secondary" onClick={loadStats}>🔄 Refresh</button>
      </div>
      <div className="stats-grid">
        <div className="stat-card accent" onClick={() => navigate('/learners')}>
          <div className="stat-label">Total Learners</div>
          <div className="stat-value">{stats.total_learners}</div>
        </div>
        <div className="stat-card success" onClick={() => navigate('/learners?status=active')}>
          <div className="stat-label">Active Learners</div>
          <div className="stat-value">{stats.active_learners}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/assignments')}>
          <div className="stat-label">Total Assignments</div>
          <div className="stat-value">{stats.total_assignments}</div>
        </div>
        <div className="stat-card accent" onClick={() => navigate('/assignments?status=pending')}>
          <div className="stat-label">Pending Assignments</div>
          <div className="stat-value">{stats.pending_assignments}</div>
        </div>
        <div className="stat-card warning" onClick={() => navigate('/assignments?status=in_progress')}>
          <div className="stat-label">In Progress</div>
          <div className="stat-value">{stats.in_progress_assignments}</div>
        </div>
        <div className="stat-card success" onClick={() => navigate('/assignments?status=completed')}>
          <div className="stat-label">Completed</div>
          <div className="stat-value">{stats.completed_assignments}</div>
        </div>
        <div className="stat-card danger" onClick={() => navigate('/assignments?is_overdue=true')}>
          <div className="stat-label">Overdue Assignments</div>
          <div className="stat-value">{stats.overdue_assignments}</div>
        </div>
        <div className="stat-card warning" onClick={() => navigate('/exemptions?status=pending')}>
          <div className="stat-label">Pending Exemptions</div>
          <div className="stat-value">{stats.pending_exemptions}</div>
        </div>
      </div>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Completion Rate</div>
          <div className="stat-value">{(stats.completion_rate * 100).toFixed(1)}%</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">On-Time Completion Rate</div>
          <div className="stat-value">{(stats.on_time_completion_rate * 100).toFixed(1)}%</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Avg Days to Complete</div>
          <div className="stat-value">{stats.average_days_to_complete.toFixed(1)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Notifications Sent Today</div>
          <div className="stat-value">{stats.notifications_sent_today}</div>
        </div>
      </div>
    </div>
  );
}