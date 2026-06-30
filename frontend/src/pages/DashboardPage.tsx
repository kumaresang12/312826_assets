import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStats } from '../types';

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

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

  if (loading) return <div className="loading"><div className="spinner"></div>Loading...</div>;
  if (error) return <div className="card"><div className="card-body" style={{ color: 'var(--color-danger)' }}>Error: {error}</div></div>;
  if (!stats) return null;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <button className="btn btn-secondary" onClick={loadStats}>🔄 Refresh</button>
      </div>
      <h3 style={{ marginBottom: '0.75rem', color: 'var(--color-text-muted)' }}>Utilities Overview</h3>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/utilities')}>
          <div className="stat-value">{stats.total_utilities}</div>
          <div className="stat-label">Total Utilities</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/utilities?status=pending')}>
          <div className="stat-value" style={{ color: 'var(--color-gray)' }}>{stats.utilities_by_status.pending || 0}</div>
          <div className="stat-label">Pending</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/utilities?status=in_progress')}>
          <div className="stat-value" style={{ color: 'var(--color-info)' }}>{stats.utilities_by_status.in_progress || 0}</div>
          <div className="stat-label">In Progress</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/utilities?status=migrated')}>
          <div className="stat-value" style={{ color: 'var(--color-warning)' }}>{stats.utilities_by_status.migrated || 0}</div>
          <div className="stat-label">Migrated</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/utilities?status=validated')}>
          <div className="stat-value" style={{ color: 'var(--color-success)' }}>{stats.utilities_by_status.validated || 0}</div>
          <div className="stat-label">Validated</div>
        </div>
      </div>
      <h3 style={{ marginBottom: '0.75rem', color: 'var(--color-text-muted)' }}>Risk Distribution</h3>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-value" style={{ color: 'var(--color-success)' }}>{stats.utilities_by_risk.low || 0}</div>
          <div className="stat-label">Low Risk</div>
        </div>
        <div className="stat-card">
          <div className="stat-value" style={{ color: 'var(--color-warning)' }}>{stats.utilities_by_risk.medium || 0}</div>
          <div className="stat-label">Medium Risk</div>
        </div>
        <div className="stat-card">
          <div className="stat-value" style={{ color: 'var(--color-danger)' }}>{stats.utilities_by_risk.high || 0}</div>
          <div className="stat-label">High Risk</div>
        </div>
      </div>
      <h3 style={{ marginBottom: '0.75rem', color: 'var(--color-text-muted)' }}>Migration Jobs</h3>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/jobs')}>
          <div className="stat-value">{stats.total_jobs}</div>
          <div className="stat-label">Total Jobs</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/jobs?status=running')}>
          <div className="stat-value" style={{ color: 'var(--color-info)' }}>{stats.jobs_by_status.running || 0}</div>
          <div className="stat-label">Running Jobs</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/jobs?status=failed')}>
          <div className="stat-value" style={{ color: 'var(--color-danger)' }}>{stats.jobs_by_status.failed || 0}</div>
          <div className="stat-label">Failed Jobs</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/jobs?status=completed')}>
          <div className="stat-value" style={{ color: 'var(--color-success)' }}>{stats.jobs_by_status.completed || 0}</div>
          <div className="stat-label">Completed Jobs</div>
        </div>
      </div>
      <h3 style={{ marginBottom: '0.75rem', color: 'var(--color-text-muted)' }}>Test Results</h3>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/test-results')}>
          <div className="stat-value">{stats.total_tests}</div>
          <div className="stat-label">Total Tests</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/test-results?passed=true')}>
          <div className="stat-value" style={{ color: 'var(--color-success)' }}>{stats.tests_passed}</div>
          <div className="stat-label">Tests Passed</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/test-results?passed=false')}>
          <div className="stat-value" style={{ color: 'var(--color-danger)' }}>{stats.tests_failed}</div>
          <div className="stat-label">Tests Failed</div>
        </div>
        <div className="stat-card">
          <div className="stat-value" style={{ color: 'var(--color-primary)' }}>{stats.overall_pass_rate.toFixed(1)}%</div>
          <div className="stat-label">Pass Rate</div>
        </div>
      </div>
    </div>
  );
}