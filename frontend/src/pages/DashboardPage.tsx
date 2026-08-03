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
  if (error) return <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>;
  if (!stats) return null;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
      </div>
      <div className="stats-grid">
        <div className="card stat-card primary" onClick={() => navigate('/components')}>
          <div className="stat-value">{stats.total_components}</div>
          <div className="stat-label">Total Components</div>
        </div>
        <div className="card stat-card success" onClick={() => navigate('/components?status=migrated')}>
          <div className="stat-value">{stats.components_migrated}</div>
          <div className="stat-label">Components Migrated</div>
        </div>
        <div className="card stat-card info" onClick={() => navigate('/components?status=in_progress')}>
          <div className="stat-value">{stats.components_in_progress}</div>
          <div className="stat-label">In Progress</div>
        </div>
        <div className="card stat-card warning" onClick={() => navigate('/components?status=pending')}>
          <div className="stat-value">{stats.components_pending}</div>
          <div className="stat-label">Pending</div>
        </div>
        <div className="card stat-card danger" onClick={() => navigate('/defects?status=open')}>
          <div className="stat-value">{stats.open_defects}</div>
          <div className="stat-label">Open Defects</div>
        </div>
        <div className="card stat-card danger" onClick={() => navigate('/defects?severity=critical')}>
          <div className="stat-value">{stats.critical_defects}</div>
          <div className="stat-label">Critical Defects</div>
        </div>
      </div>
      <div className="stats-grid">
        <div className="card">
          <div className="stat-value">{stats.migration_percentage.toFixed(1)}%</div>
          <div className="stat-label">Migration Progress</div>
        </div>
        <div className="card">
          <div className="stat-value">{stats.average_test_coverage !== null ? `${stats.average_test_coverage.toFixed(1)}%` : 'N/A'}</div>
          <div className="stat-label">Avg Test Coverage</div>
        </div>
        <div className="card">
          <div className="stat-value">{stats.total_estimated_hours}h</div>
          <div className="stat-label">Estimated Hours</div>
        </div>
        <div className="card">
          <div className="stat-value">{stats.total_actual_hours}h</div>
          <div className="stat-label">Actual Hours</div>
        </div>
        <div className="card">
          <div className="stat-value">{stats.total_defects}</div>
          <div className="stat-label">Total Defects</div>
        </div>
      </div>
    </div>
  );
}