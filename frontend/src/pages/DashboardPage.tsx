import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStatsResponse } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null);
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
  if (error) return <div className="empty-state"><p className="empty-state-text">Error: {error}</p></div>;
  if (!stats) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <button className="btn btn-secondary" onClick={loadStats}>🔄 Refresh</button>
      </div>
      <div className="stats-grid">
        <div className="card stat-card" onClick={() => navigate('/components')}>
          <div className="stat-label">Total Components</div>
          <div className="stat-value">{stats.total_components}</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/components?status=migrated')}>
          <div className="stat-label">Migrated</div>
          <div className="stat-value success">{stats.migrated_components}</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/components?status=in_progress')}>
          <div className="stat-label">In Progress</div>
          <div className="stat-value primary">{stats.in_progress_components}</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/components?status=pending')}>
          <div className="stat-label">Pending</div>
          <div className="stat-value warning">{stats.pending_components}</div>
        </div>
      </div>
      <div className="card active-wave-card">
        <div className="active-wave-title">Overall Progress</div>
        <div className="active-wave-name">{stats.overall_progress_percent.toFixed(1)}% Complete</div>
        <div className="progress-bar">
          <div className="progress-fill" style={{ width: `${stats.overall_progress_percent}%` }} />
        </div>
      </div>
      {stats.active_wave_name && (
        <div className="card active-wave-card">
          <div className="active-wave-title">Active Wave</div>
          <div className="active-wave-name">Wave {stats.active_wave_number}: {stats.active_wave_name}</div>
          <button className="btn btn-secondary" onClick={() => navigate('/waves')} style={{ marginTop: '0.75rem' }}>
            View Active Wave →
          </button>
        </div>
      )}
      <div className="stats-grid" style={{ marginTop: '1.5rem' }}>
        <div className="card stat-card">
          <div className="stat-label">Avg Test Coverage</div>
          <div className="stat-value">{stats.average_test_coverage.toFixed(1)}%</div>
        </div>
        <div className="card stat-card">
          <div className="stat-label">Quality Gates Passed</div>
          <div className="stat-value success">{stats.quality_gates_passed}</div>
        </div>
        <div className="card stat-card">
          <div className="stat-label">Quality Gates Failed</div>
          <div className="stat-value danger">{stats.quality_gates_failed}</div>
        </div>
        <div className="card stat-card">
          <div className="stat-label">Quality Gates Pending</div>
          <div className="stat-value">{stats.quality_gates_pending}</div>
        </div>
      </div>
    </div>
  );
}