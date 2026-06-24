import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStats, TestRunResponse } from '../types';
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
  if (error) return <div className="empty-state"><p>Error: {error}</p></div>;
  if (!stats) return null;
  const statusColors: Record<string, string> = {
    pending: 'gray', in_progress: 'blue', testing: 'yellow', deployed: 'green', decommissioned: 'dark-gray',
    passed: 'green', failed: 'red', running: 'blue'
  };
  const formatDate = (d: string) => new Date(d).toLocaleDateString();
  return (
    <div>
      <div className="page-header"><h1 className="page-title">Migration Dashboard</h1></div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/applications')}>
          <div className="stat-label">Total Applications</div>
          <div className="stat-value">{stats.total_applications}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/issues?status=open')}>
          <div className="stat-label">Open Issues</div>
          <div className="stat-value danger">{stats.open_issues}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/issues?severity=critical')}>
          <div className="stat-label">Critical Issues</div>
          <div className="stat-value danger">{stats.critical_issues}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Lines of Code</div>
          <div className="stat-value">{stats.total_lines_of_code.toLocaleString()}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Migrated Lines</div>
          <div className="stat-value">{stats.migrated_lines_of_code.toLocaleString()}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Avg. Coverage</div>
          <div className="stat-value">{stats.average_coverage_percent !== null ? `${stats.average_coverage_percent.toFixed(1)}%` : 'N/A'}</div>
        </div>
      </div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="card-header">Applications by Status</div>
        <div className="card-body">
          <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
            {Object.entries(stats.applications_by_status).map(([status, count]) => (
              <div key={status} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span className={`pill pill-${status}`}>{status.replace('_', ' ')}</span>
                <span style={{ fontWeight: 600 }}>{count}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="card">
        <div className="card-header">Latest Test Runs</div>
        <div className="card-body">
          {stats.latest_test_runs.length === 0 ? (
            <div className="empty-state"><p>No test runs yet</p></div>
          ) : (
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Application</th>
                    <th>Type</th>
                    <th>Status</th>
                    <th>Tests</th>
                    <th>Coverage</th>
                    <th>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.latest_test_runs.map((run: TestRunResponse) => (
                    <tr key={run.id} onClick={() => navigate('/test-runs')} style={{ cursor: 'pointer' }}>
                      <td>{run.application_name}</td>
                      <td>{run.test_type}</td>
                      <td><span className={`pill pill-${statusColors[run.status] || 'gray'}`}>{run.status}</span></td>
                      <td>{run.tests_passed}/{run.tests_total}</td>
                      <td>{run.coverage_percent !== null ? `${run.coverage_percent}%` : '-'}</td>
                      <td>{formatDate(run.created_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}