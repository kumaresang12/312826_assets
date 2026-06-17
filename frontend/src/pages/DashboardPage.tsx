import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStatsResponse } from '../types';

export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null);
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
  if (error) return <div className="card" style={{ color: 'var(--priority-critical)' }}>Error: {error}</div>;
  if (!stats) return null;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/components')}>
          <div className="stat-value">{stats.total_components}</div>
          <div className="stat-label">Total Components</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/test-suites')}>
          <div className="stat-value">{stats.total_test_suites}</div>
          <div className="stat-label">Total Test Suites</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/incidents')}>
          <div className="stat-value">{stats.total_incidents}</div>
          <div className="stat-label">Total Incidents</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/incidents?status=open')}>
          <div className="stat-value" style={{ color: 'var(--incident-open)' }}>{stats.open_incidents}</div>
          <div className="stat-label">Open Incidents</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/incidents?severity=critical')}>
          <div className="stat-value" style={{ color: 'var(--priority-critical)' }}>{stats.critical_incidents}</div>
          <div className="stat-label">Critical Incidents</div>
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
        <div className="card">
          <h3 style={{ marginBottom: '12px' }}>Components by Status</h3>
          <div className="status-breakdown">
            <div className="status-item"><span>Pending</span><span className="pill pill-pending">{stats.components_by_status.pending}</span></div>
            <div className="status-item"><span>In Progress</span><span className="pill pill-in_progress">{stats.components_by_status.in_progress}</span></div>
            <div className="status-item"><span>Migrated</span><span className="pill pill-migrated">{stats.components_by_status.migrated}</span></div>
            <div className="status-item"><span>Tested</span><span className="pill pill-tested">{stats.components_by_status.tested}</span></div>
            <div className="status-item"><span>Deployed</span><span className="pill pill-deployed">{stats.components_by_status.deployed}</span></div>
          </div>
        </div>
        <div className="card">
          <h3 style={{ marginBottom: '12px' }}>Test Suites by Status</h3>
          <div className="status-breakdown">
            <div className="status-item"><span>Not Started</span><span className="pill pill-not_started">{stats.test_suites_by_status.not_started}</span></div>
            <div className="status-item"><span>Writing</span><span className="pill pill-writing">{stats.test_suites_by_status.writing}</span></div>
            <div className="status-item"><span>Passing</span><span className="pill pill-passing">{stats.test_suites_by_status.passing}</span></div>
            <div className="status-item"><span>Failing</span><span className="pill pill-failing">{stats.test_suites_by_status.failing}</span></div>
          </div>
        </div>
      </div>
    </div>
  );
}