import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStats } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      try {
        const data = await get_dashboard_stats();
        setStats(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);
  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="empty-state">{error}</div>;
  if (!stats) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Dashboard</h1>
      </div>
      <div className="stats-grid">
        <div className="stat-card accent" onClick={() => navigate('/applications')}>
          <div className="stat-label">Total Applications</div>
          <div className="stat-value">{stats.total_applications}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/applications?status=pending')}>
          <div className="stat-label">Pending</div>
          <div className="stat-value">{stats.applications_pending}</div>
        </div>
        <div className="stat-card accent" onClick={() => navigate('/applications?status=in_progress')}>
          <div className="stat-label">In Progress</div>
          <div className="stat-value">{stats.applications_in_progress}</div>
        </div>
        <div className="stat-card warning" onClick={() => navigate('/applications?status=testing')}>
          <div className="stat-label">Testing</div>
          <div className="stat-value">{stats.applications_testing}</div>
        </div>
        <div className="stat-card success" onClick={() => navigate('/applications?status=completed')}>
          <div className="stat-label">Completed</div>
          <div className="stat-value">{stats.applications_completed}</div>
        </div>
        <div className="stat-card danger" onClick={() => navigate('/applications?status=rollback')}>
          <div className="stat-label">Rollback</div>
          <div className="stat-value">{stats.applications_rollback}</div>
        </div>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/waves')}>
          <div className="stat-label">Total Waves</div>
          <div className="stat-value">{stats.total_waves}</div>
        </div>
        <div className="stat-card accent" onClick={() => navigate('/waves?status=active')}>
          <div className="stat-label">Active Waves</div>
          <div className="stat-value">{stats.active_waves}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/issues')}>
          <div className="stat-label">Total Issues</div>
          <div className="stat-value">{stats.total_issues}</div>
        </div>
        <div className="stat-card danger" onClick={() => navigate('/issues?status=open')}>
          <div className="stat-label">Open Issues</div>
          <div className="stat-value">{stats.open_issues}</div>
        </div>
        <div className="stat-card danger" onClick={() => navigate('/issues?severity=critical')}>
          <div className="stat-label">Critical Issues</div>
          <div className="stat-value">{stats.critical_issues}</div>
        </div>
      </div>
    </div>
  );
}