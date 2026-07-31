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
  if (error) return <div className="empty-state"><p>Error: {error}</p></div>;
  if (!stats) return null;
  return (
    <div>
      <div className="page-header">
        <h2>Migration Dashboard</h2>
        <button className="refresh-btn" onClick={loadStats} title="Refresh">🔄</button>
      </div>
      <div className="stats-grid">
        <div className="card stat-card" onClick={() => navigate('/components')}>
          <div className="stat-value">{stats.total_components}</div>
          <div className="stat-label">Total Components</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/components?status=pending')}>
          <div className="stat-value">{stats.components_by_status.pending ?? 0}</div>
          <div className="stat-label">Pending</div>
        </div>
        <div className="card stat-card accent" onClick={() => navigate('/components?status=in_progress')}>
          <div className="stat-value">{stats.components_by_status.in_progress ?? 0}</div>
          <div className="stat-label">In Progress</div>
        </div>
        <div className="card stat-card warning" onClick={() => navigate('/components?status=testing')}>
          <div className="stat-value">{stats.components_by_status.testing ?? 0}</div>
          <div className="stat-label">Testing</div>
        </div>
        <div className="card stat-card success" onClick={() => navigate('/components?status=completed')}>
          <div className="stat-value">{stats.components_by_status.completed ?? 0}</div>
          <div className="stat-label">Completed</div>
        </div>
        <div className="card stat-card danger" onClick={() => navigate('/components?status=rolled_back')}>
          <div className="stat-value">{stats.components_by_status.rolled_back ?? 0}</div>
          <div className="stat-label">Rolled Back</div>
        </div>
      </div>
      <h3 style={{ marginBottom: 16 }}>By Wave</h3>
      <div className="stats-grid">
        {(['alpha', 'beta', 'gamma', 'delta', 'omega'] as const).map(wave => (
          <div key={wave} className="card stat-card" onClick={() => navigate(`/components?wave=${wave}`)}>
            <div className="stat-value">{stats.components_by_wave[wave] ?? 0}</div>
            <div className="stat-label">{wave.charAt(0).toUpperCase() + wave.slice(1)} Wave</div>
          </div>
        ))}
      </div>
      <h3 style={{ margin: '24px 0 16px' }}>Quality Metrics</h3>
      <div className="stats-grid">
        <div className="card stat-card" onClick={() => navigate('/defects')}>
          <div className="stat-value">{stats.total_defects}</div>
          <div className="stat-label">Total Defects</div>
        </div>
        <div className="card stat-card danger" onClick={() => navigate('/defects?status=open')}>
          <div className="stat-value">{stats.open_defects}</div>
          <div className="stat-label">Open Defects</div>
        </div>
        <div className="card stat-card danger" onClick={() => navigate('/defects?severity=p0')}>
          <div className="stat-value">{stats.critical_defects ?? 0}</div>
          <div className="stat-label">Critical (P0)</div>
        </div>
        <div className="card stat-card success">
          <div className="stat-value">{stats.avg_coverage_percent.toFixed(1)}%</div>
          <div className="stat-label">Avg Coverage</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/test-runs')}>
          <div className="stat-value">{stats.tests_today}</div>
          <div className="stat-label">Tests Today</div>
        </div>
      </div>
    </div>
  );
}