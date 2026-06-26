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
  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
        Loading dashboard...
      </div>
    );
  }
  if (error) {
    return <div className="error-message">{error}</div>;
  }
  if (!stats) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/waves')}>
          <div className="stat-label">Total Waves</div>
          <div className="stat-value">{stats.total_waves}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/waves?status=in_progress')}>
          <div className="stat-label">Active Waves</div>
          <div className="stat-value success">{stats.active_waves}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/components')}>
          <div className="stat-label">Total Components</div>
          <div className="stat-value">{stats.total_components}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/components?status=migrated')}>
          <div className="stat-label">Migrated Components</div>
          <div className="stat-value success">{stats.migrated_components}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/components?status=verified')}>
          <div className="stat-label">Verified Components</div>
          <div className="stat-value">{stats.verified_components}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Overall Progress</div>
          <div className="stat-value">{stats.overall_progress.toFixed(1)}%</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Avg Test Coverage</div>
          <div className="stat-value">{stats.average_test_coverage.toFixed(1)}%</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/defects?status=open')}>
          <div className="stat-label">Open Defects</div>
          <div className="stat-value warning">{stats.open_defects}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/defects?severity=critical')}>
          <div className="stat-label">Critical Defects</div>
          <div className="stat-value error">{stats.critical_defects}</div>
        </div>
      </div>
    </div>
  );
}