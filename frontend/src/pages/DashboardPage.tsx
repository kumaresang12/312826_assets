import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStatsResponse } from '../types';

export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadStats = async () => {
    try {
      setLoading(true);
      const data = await get_dashboard_stats();
      setStats(data);
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStats();
  }, []);

  if (loading) {
    return (
      <div className="page">
        <div className="page-header">
          <h1 className="page-title">Dashboard</h1>
          <button className="btn btn-secondary" onClick={loadStats}>
            Refresh
          </button>
        </div>
        <div className="stats-grid">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="stat-card loading-skeleton" style={{ height: '120px' }}></div>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="page">
        <div className="page-header">
          <h1 className="page-title">Dashboard</h1>
          <button className="btn btn-secondary" onClick={loadStats}>
            Refresh
          </button>
        </div>
        <div className="card">
          <div className="card-body">
            <div style={{ color: 'var(--danger)' }}>Error: {error}</div>
          </div>
        </div>
      </div>
    );
  }

  if (!stats) return null;

  return (
    <div className="page">
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <button className="btn btn-secondary" onClick={loadStats}>
          Refresh
        </button>
      </div>

      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/projects')}>
          <div className="stat-value">{stats.total_projects}</div>
          <div className="stat-label">Total Projects</div>
        </div>

        <div className="stat-card" onClick={() => navigate('/projects?status=in-progress')}>
          <div className="stat-value">{stats.active_projects}</div>
          <div className="stat-label">Active Projects</div>
        </div>

        <div className="stat-card" onClick={() => navigate('/projects?status=completed')}>
          <div className="stat-value">{stats.completed_projects}</div>
          <div className="stat-label">Completed Projects</div>
        </div>

        <div className="stat-card" onClick={() => navigate('/components')}>
          <div className="stat-value">{stats.total_components}</div>
          <div className="stat-label">Total Components</div>
        </div>

        <div className="stat-card" onClick={() => navigate('/components?status=completed')}>
          <div className="stat-value">{stats.completed_components}</div>
          <div className="stat-label">Completed Components</div>
        </div>

        <div className="stat-card" onClick={() => navigate('/test-cases')}>
          <div className="stat-value">{stats.total_test_cases}</div>
          <div className="stat-label">Total Test Cases</div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Summary Metrics</h2>
        </div>
        <div className="card-body">
          <div className="stats-grid">
            <div>
              <div className="stat-value">{stats.passed_test_cases}</div>
              <div className="stat-label">Passed Test Cases</div>
            </div>
            <div>
              <div className="stat-value">
                {stats.overall_test_coverage ? `${stats.overall_test_coverage.toFixed(1)}%` : 'N/A'}
              </div>
              <div className="stat-label">Overall Test Coverage</div>
            </div>
            <div>
              <div className="stat-value">
                {stats.average_component_completion_time ? `${stats.average_component_completion_time.toFixed(1)}h` : 'N/A'}
              </div>
              <div className="stat-label">Avg. Component Time</div>
            </div>
            <div>
              <div className="stat-value">
                {stats.average_bundle_size_reduction ? `${stats.average_bundle_size_reduction.toFixed(1)}%` : 'N/A'}
              </div>
              <div className="stat-label">Avg. Bundle Size Reduction</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}