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
  useEffect(() => { loadStats(); }, []);
  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="empty-state"><p>Error: {error}</p></div>;
  if (!stats) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <button className="btn btn-secondary" onClick={loadStats}>🔄 Refresh</button>
      </div>
      <div className="stats-grid">
        <div className="card stat-card primary" onClick={() => navigate('/components')}>
          <div className="stat-value">{stats.total_components}</div>
          <div className="stat-label">Total Components</div>
        </div>
        <div className="card stat-card success" onClick={() => navigate('/components?status=completed')}>
          <div className="stat-value">{stats.completed_components}</div>
          <div className="stat-label">Completed</div>
        </div>
        <div className="card stat-card info" onClick={() => navigate('/components?status=in_progress')}>
          <div className="stat-value">{stats.in_progress_components}</div>
          <div className="stat-label">In Progress</div>
        </div>
        <div className="card stat-card danger" onClick={() => navigate('/components?status=blocked')}>
          <div className="stat-value">{stats.blocked_components}</div>
          <div className="stat-label">Blocked</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/components?status=pending')}>
          <div className="stat-value">{stats.pending_components}</div>
          <div className="stat-label">Pending</div>
        </div>
        <div className="card stat-card warning" onClick={() => navigate('/components?status=testing')}>
          <div className="stat-value">{stats.testing_components}</div>
          <div className="stat-label">Testing</div>
        </div>
      </div>
      <div className="stats-grid">
        <div className="card stat-card danger" onClick={() => navigate('/issues?status=open')}>
          <div className="stat-value">{stats.open_issues}</div>
          <div className="stat-label">Open Issues</div>
        </div>
        <div className="card stat-card danger" onClick={() => navigate('/issues?severity=critical')}>
          <div className="stat-value">{stats.critical_issues}</div>
          <div className="stat-label">Critical Issues</div>
        </div>
        <div className="card stat-card info" onClick={() => navigate('/team')}>
          <div className="stat-value">{stats.team_size}</div>
          <div className="stat-label">Team Members</div>
        </div>
        <div className="card stat-card success">
          <div className="stat-value">{stats.completion_percentage.toFixed(1)}%</div>
          <div className="stat-label">Completion</div>
        </div>
        <div className="card stat-card">
          <div className="stat-value">{stats.average_test_coverage.toFixed(1)}%</div>
          <div className="stat-label">Avg Test Coverage</div>
        </div>
      </div>
    </div>
  );
}