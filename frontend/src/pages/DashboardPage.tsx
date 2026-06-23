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
    setError(null);
    try {
      const data = await get_dashboard_stats();
      setStats(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadStats();
  }, []);
  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="card" style={{ color: 'var(--color-error)' }}>Error: {error}</div>;
  if (!stats) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <button className="btn btn-secondary" onClick={loadStats}>↻ Refresh</button>
      </div>
      <div className="stats-grid">
        <div className="stat-card primary" onClick={() => navigate('/pipelines')}>
          <div className="stat-label">Total Pipelines</div>
          <div className="stat-value">{stats.total_pipelines}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/pipelines?status=running')}>
          <div className="stat-label">Active Pipelines</div>
          <div className="stat-value">{stats.active_pipelines}</div>
        </div>
        <div className="stat-card success" onClick={() => navigate('/pipelines?status=completed')}>
          <div className="stat-label">Completed</div>
          <div className="stat-value">{stats.completed_pipelines}</div>
        </div>
        <div className="stat-card error" onClick={() => navigate('/pipelines?status=failed')}>
          <div className="stat-label">Failed</div>
          <div className="stat-value">{stats.failed_pipelines}</div>
        </div>
        <div className="stat-card warning" onClick={() => navigate('/checkpoints?status=pending')}>
          <div className="stat-label">Pending Checkpoints</div>
          <div className="stat-value">{stats.pending_checkpoints}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/jobs?status=running')}>
          <div className="stat-label">Running Jobs</div>
          <div className="stat-value">{stats.running_jobs}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Records Processed</div>
          <div className="stat-value">{stats.total_records_processed.toLocaleString()}</div>
        </div>
        <div className="stat-card success">
          <div className="stat-label">Compliance Pass Rate</div>
          <div className="stat-value">{(stats.compliance_pass_rate * 100).toFixed(1)}%</div>
        </div>
      </div>
    </div>
  );
}