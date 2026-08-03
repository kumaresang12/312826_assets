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
  if (error) return <div className="error">{error}</div>;
  if (!stats) return null;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Dashboard</h1>
        <button className="btn btn-secondary" onClick={loadStats}>🔄 Refresh</button>
      </div>
      <div className="stats-grid">
        <div className="card stat-card" onClick={() => navigate('/components')}>
          <div className="stat-label">Total Components</div>
          <div className="stat-value">{stats.total_components}</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/components?status=in_progress')}>
          <div className="stat-label">In Progress</div>
          <div className="stat-value warning">{stats.components_in_progress}</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/components?status=completed')}>
          <div className="stat-label">Completed</div>
          <div className="stat-value success">{stats.components_completed}</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/components?status=pending')}>
          <div className="stat-label">Pending</div>
          <div className="stat-value">{stats.components_pending}</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/incidents?status=open')}>
          <div className="stat-label">Open Incidents</div>
          <div className="stat-value error">{stats.open_incidents}</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/incidents?severity=P0')}>
          <div className="stat-label">P0 Incidents</div>
          <div className="stat-value error">{stats.p0_incidents}</div>
        </div>
        <div className="card stat-card">
          <div className="stat-label">Overall Progress</div>
          <div className="stat-value">{stats.overall_progress_percent.toFixed(1)}%</div>
          <div className="progress-bar" style={{ marginTop: '0.5rem' }}>
            <div className="progress-fill" style={{ width: `${stats.overall_progress_percent}%` }} />
          </div>
        </div>
        <div className="card stat-card">
          <div className="stat-label">Avg Test Coverage</div>
          <div className="stat-value">{stats.avg_coverage_percent.toFixed(1)}%</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/test-results')}>
          <div className="stat-label">Total Test Runs</div>
          <div className="stat-value">{stats.total_test_runs}</div>
        </div>
        <div className="card stat-card">
          <div className="stat-label">Recent Pass Rate</div>
          <div className="stat-value success">{stats.recent_test_pass_rate.toFixed(1)}%</div>
        </div>
      </div>
    </div>
  );
}