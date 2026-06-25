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
  useEffect(() => { loadStats(); }, []);
  if (loading) return <div className="loading"><div className="spinner"></div>Loading dashboard...</div>;
  if (error) return <div className="empty-state"><p>Error: {error}</p><button className="btn btn-primary" onClick={loadStats}>Retry</button></div>;
  if (!stats) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Dashboard</h1>
        <button className="btn btn-secondary" onClick={loadStats}>🔄 Refresh</button>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/applications')}>
          <div className="stat-value">{stats.total_applications}</div>
          <div className="stat-label">Total Applications</div>
        </div>
        <div className="stat-card success" onClick={() => navigate('/applications?status=completed')}>
          <div className="stat-value">{stats.applications_completed}</div>
          <div className="stat-label">Completed</div>
        </div>
        <div className="stat-card info" onClick={() => navigate('/applications?status=in_progress')}>
          <div className="stat-value">{stats.applications_in_progress}</div>
          <div className="stat-label">In Progress</div>
        </div>
        <div className="stat-card danger" onClick={() => navigate('/applications?status=blocked')}>
          <div className="stat-value">{stats.applications_blocked}</div>
          <div className="stat-label">Blocked</div>
        </div>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/components')}>
          <div className="stat-value">{stats.total_components}</div>
          <div className="stat-label">Total Components</div>
        </div>
        <div className="stat-card success" onClick={() => navigate('/components?migration_status=migrated')}>
          <div className="stat-value">{stats.components_migrated}</div>
          <div className="stat-label">Migrated</div>
        </div>
        <div className="stat-card success" onClick={() => navigate('/components?migration_status=validated')}>
          <div className="stat-value">{stats.components_validated}</div>
          <div className="stat-label">Validated</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.average_coverage_percent?.toFixed(1) ?? 0}%</div>
          <div className="stat-label">Avg Coverage</div>
        </div>
      </div>
      <div className="card">
        <div className="card-header">Tier Progress</div>
        <div className="card-body">
          <div className="tier-progress-list">
            {stats.tier_progress?.map(tp => (
              <div key={tp.tier} className="tier-progress-item" onClick={() => navigate(`/applications?tier=${tp.tier}`)}>
                <div className={`tier-badge tier-${tp.tier}`}>{tp.tier}</div>
                <div className="tier-progress-info">
                  <div className="tier-progress-label">Tier {tp.tier}</div>
                  <div className="tier-progress-stats">{tp.completed_apps} / {tp.total_apps} apps completed</div>
                </div>
                <div style={{ flex: 1 }}>
                  <div className="progress-bar">
                    <div className="progress-fill" style={{ width: `${tp.progress_percent}%` }}></div>
                  </div>
                </div>
                <div style={{ fontWeight: 600, minWidth: 50, textAlign: 'right' }}>{tp.progress_percent?.toFixed(0)}%</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}