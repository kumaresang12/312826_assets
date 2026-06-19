import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStats } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const fetchStats = async () => {
    setLoading(true);
    try {
      const data = await get_dashboard_stats();
      setStats(data);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    fetchStats();
  }, []);
  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!stats) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <button className="btn btn-secondary" onClick={fetchStats}>↻ Refresh</button>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/resources')}>
          <div className="stat-label">Total Resources</div>
          <div className="stat-value">{stats.total_resources}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/resources?status=active')}>
          <div className="stat-label">Active Resources</div>
          <div className="stat-value">{stats.active_resources}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/migrations')}>
          <div className="stat-label">Total Migrations</div>
          <div className="stat-value">{stats.total_migrations}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/migrations?status=pending')}>
          <div className="stat-label">Pending Migrations</div>
          <div className="stat-value">{stats.pending_migrations}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/migrations?status=in_progress')}>
          <div className="stat-label">In Progress</div>
          <div className="stat-value">{stats.in_progress_migrations}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/migrations?status=completed')}>
          <div className="stat-label">Completed Migrations</div>
          <div className="stat-value">{stats.completed_migrations}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/migrations?status=failed')}>
          <div className="stat-label">Failed Migrations</div>
          <div className="stat-value">{stats.failed_migrations}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/pipelines')}>
          <div className="stat-label">Total Pipelines</div>
          <div className="stat-value">{stats.total_pipelines}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/pipelines?status=running')}>
          <div className="stat-label">Running Pipelines</div>
          <div className="stat-value">{stats.running_pipelines}</div>
        </div>
      </div>
    </div>
  );
}