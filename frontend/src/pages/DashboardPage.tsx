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
  if (error) return <div className="error-message">{error}</div>;
  if (!stats) return null;

  const progressPercent = stats.total_components > 0
    ? Math.round(((stats.components_by_status.migrated + stats.components_by_status.validated) / stats.total_components) * 100)
    : 0;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Dashboard</h1>
      </div>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Total Components</div>
          <div className="stat-value">{stats.total_components}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Migration Progress</div>
          <div className="stat-value">{progressPercent}%</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Average Coverage</div>
          <div className="stat-value">{stats.average_coverage_percent.toFixed(1)}%</div>
        </div>
        <div className="stat-card clickable" onClick={() => navigate('/issues?issue_status=open')}>
          <div className="stat-label">Open Issues</div>
          <div className="stat-value">{stats.open_issues}</div>
        </div>
        <div className="stat-card clickable" onClick={() => navigate('/issues?severity=critical')}>
          <div className="stat-label">Critical Issues</div>
          <div className="stat-value" style={{ color: 'var(--danger)' }}>{stats.critical_issues}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Issues</div>
          <div className="stat-value">{stats.total_issues}</div>
        </div>
      </div>
      <div className="stats-grid">
        <div className="card">
          <h3 style={{ marginBottom: '1rem' }}>Components by Status</h3>
          <div className="status-breakdown">
            <div className="status-item">
              <span className="pill pill-gray">Pending</span>
              <span className="status-count">{stats.components_by_status.pending}</span>
            </div>
            <div className="status-item">
              <span className="pill pill-blue">In Progress</span>
              <span className="status-count">{stats.components_by_status.in_progress}</span>
            </div>
            <div className="status-item">
              <span className="pill pill-yellow">Migrated</span>
              <span className="status-count">{stats.components_by_status.migrated}</span>
            </div>
            <div className="status-item">
              <span className="pill pill-green">Validated</span>
              <span className="status-count">{stats.components_by_status.validated}</span>
            </div>
          </div>
        </div>
        <div className="card">
          <h3 style={{ marginBottom: '1rem' }}>Components by Wave</h3>
          <div className="status-breakdown">
            <div className="status-item">
              <span className="pill pill-indigo">Foundation</span>
              <span className="status-count">{stats.components_by_wave.foundation}</span>
            </div>
            <div className="status-item">
              <span className="pill pill-blue">Core Services</span>
              <span className="status-count">{stats.components_by_wave.core_services}</span>
            </div>
            <div className="status-item">
              <span className="pill pill-orange">Critical Features</span>
              <span className="status-count">{stats.components_by_wave.critical_features}</span>
            </div>
            <div className="status-item">
              <span className="pill pill-teal">Secondary Features</span>
              <span className="status-count">{stats.components_by_wave.secondary_features}</span>
            </div>
            <div className="status-item">
              <span className="pill pill-green">Optimization</span>
              <span className="status-count">{stats.components_by_wave.optimization}</span>
            </div>
          </div>
        </div>
      </div>
      <div className="stats-grid" style={{ marginTop: '1rem' }}>
        <div className="stat-card">
          <div className="stat-label">Estimated Hours</div>
          <div className="stat-value">{stats.total_estimated_hours.toFixed(1)}h</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Actual Hours</div>
          <div className="stat-value">{stats.total_actual_hours.toFixed(1)}h</div>
        </div>
      </div>
    </div>
  );
}