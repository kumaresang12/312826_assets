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
  if (loading) {
    return <div className="loading"><div className="spinner"></div></div>;
  }
  if (error) {
    return <div className="card"><p style={{ color: 'var(--status-rolled-back)' }}>Error: {error}</p></div>;
  }
  if (!stats) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <button className="btn btn-secondary" onClick={loadStats}>🔄 Refresh</button>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/applications')}>
          <div className="stat-label">Total Applications</div>
          <div className="stat-value">{stats.total_applications}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/applications')}>
          <div className="stat-label">Overall Migration Progress</div>
          <div className="stat-value">{stats.overall_migration_progress.toFixed(1)}%</div>
          <div className="progress-bar" style={{ marginTop: '0.5rem' }}>
            <div className="progress-fill" style={{ width: `${stats.overall_migration_progress}%` }}></div>
          </div>
        </div>
        <div className="stat-card" onClick={() => navigate('/team')}>
          <div className="stat-label">Team Members</div>
          <div className="stat-value">{stats.total_team_members}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/team')}>
          <div className="stat-label">Training Completion</div>
          <div className="stat-value">{stats.training_completion_rate.toFixed(1)}%</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/testing?test_type=uat')}>
          <div className="stat-label">Avg UAT Pass Rate</div>
          <div className="stat-value">{stats.average_uat_pass_rate.toFixed(1)}%</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/applications')}>
          <div className="stat-label">Applications at Risk</div>
          <div className="stat-value" style={{ color: stats.applications_at_risk > 0 ? 'var(--status-rolled-back)' : 'inherit' }}>
            {stats.applications_at_risk}
          </div>
        </div>
      </div>
      <div className="card">
        <h3 style={{ marginBottom: '1rem' }}>Applications by Status</h3>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
          {Object.entries(stats.applications_by_status).map(([status, count]) => (
            <div
              key={status}
              onClick={() => navigate(`/applications?status=${status}`)}
              style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.5rem' }}
            >
              <span className={`pill pill-${status.replace('_', '-')}`}>{status.replace('_', ' ')}</span>
              <span style={{ fontWeight: 600 }}>{count}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="card" style={{ marginTop: '1rem' }}>
        <h3 style={{ marginBottom: '1rem' }}>Applications by Priority</h3>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
          {Object.entries(stats.applications_by_priority).map(([priority, count]) => (
            <div
              key={priority}
              onClick={() => navigate(`/applications?priority=${priority}`)}
              style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.5rem' }}
            >
              <span className={`pill pill-${priority}`}>{priority}</span>
              <span style={{ fontWeight: 600 }}>{count}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}