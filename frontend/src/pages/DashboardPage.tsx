import React, { useEffect, useState } from 'react';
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
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error-message">{error}</div>;
  if (!stats) return null;
  const coverageClass = stats.average_coverage >= 80 ? 'coverage-high' : stats.average_coverage >= 50 ? 'coverage-medium' : 'coverage-low';
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/projects')}>
          <div className="stat-label">Total Projects</div>
          <div className="stat-value">{stats.total_projects}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/projects?status=in_progress')}>
          <div className="stat-label">Active Projects</div>
          <div className="stat-value">{stats.active_projects}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/projects?status=completed')}>
          <div className="stat-label">Completed Projects</div>
          <div className="stat-value">{stats.completed_projects}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/components')}>
          <div className="stat-label">Total Components</div>
          <div className="stat-value">{stats.total_components}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/components?status=migrated')}>
          <div className="stat-label">Migrated Components</div>
          <div className="stat-value">{stats.migrated_components}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/components?status=pending')}>
          <div className="stat-label">Pending Components</div>
          <div className="stat-value">{stats.pending_components}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Average Coverage</div>
          <div className={`stat-value ${coverageClass}`}>{stats.average_coverage.toFixed(1)}%</div>
        </div>
      </div>
      <div className="card">
        <h2 className="section-title">Recent Test Results</h2>
        {stats.recent_test_results.length === 0 ? (
          <div className="empty-state"><p>No recent test results.</p></div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Project</th>
                <th>Component</th>
                <th>Type</th>
                <th>Status</th>
                <th>Coverage</th>
                <th>Run At</th>
              </tr>
            </thead>
            <tbody>
              {stats.recent_test_results.slice(0, 5).map((result) => (
                <tr key={result.id} onClick={() => navigate('/test-results')} style={{ cursor: 'pointer' }}>
                  <td>{result.project_name}</td>
                  <td>{result.component_name || '-'}</td>
                  <td>{result.test_type}</td>
                  <td>
                    <span className={`pill ${result.passed ? 'pill-green' : 'pill-red'}`}>
                      {result.passed ? 'Passed' : 'Failed'}
                    </span>
                  </td>
                  <td>{result.coverage_percent !== null ? `${result.coverage_percent}%` : '-'}</td>
                  <td>{new Date(result.run_at).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}