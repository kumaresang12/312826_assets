import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStatsResponse } from '../types';

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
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
    loadStats();
  }, []);

  const handleRefresh = async () => {
    try {
      const data = await get_dashboard_stats();
      setStats(data);
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    }
  };

  if (loading) {
    return <div className="loading">Loading dashboard...</div>;
  }

  if (error) {
    return (
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <div>Error: {error}</div>
      </div>
    );
  }

  if (!stats) return null;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Dashboard</h1>
        <button onClick={handleRefresh} className="button button-primary">
          Refresh
        </button>
      </div>

      <div className="stats-grid">
        <div 
          className="stat-card"
          onClick={() => navigate('/components')}
        >
          <div className="stat-number">{stats.total_components}</div>
          <div className="stat-label">Total Components</div>
        </div>

        <div 
          className="stat-card"
          onClick={() => navigate('/components?status=completed')}
        >
          <div className="stat-number">{stats.completed_components}</div>
          <div className="stat-label">Completed Components</div>
        </div>

        <div 
          className="stat-card"
          onClick={() => navigate('/modules')}
        >
          <div className="stat-number">{stats.total_modules}</div>
          <div className="stat-label">Total Modules</div>
        </div>

        <div 
          className="stat-card"
          onClick={() => navigate('/modules?status=completed')}
        >
          <div className="stat-number">{stats.completed_modules}</div>
          <div className="stat-label">Completed Modules</div>
        </div>

        <div className="stat-card">
          <div className="stat-number">{stats.average_coverage.toFixed(1)}%</div>
          <div className="stat-label">Average Test Coverage</div>
        </div>

        <div className="stat-card">
          <div className="stat-number">{stats.total_test_suites}</div>
          <div className="stat-label">Total Test Suites</div>
        </div>

        {stats.bundle_size_reduction && (
          <div className="stat-card">
            <div className="stat-number">{stats.bundle_size_reduction.toFixed(1)}%</div>
            <div className="stat-label">Bundle Size Reduction</div>
          </div>
        )}
      </div>
    </div>
  );
}