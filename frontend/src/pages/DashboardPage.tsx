import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_summary } from '../api-client';
import type { DashboardSummary, TestResultResponse } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      try {
        const data = await get_dashboard_summary();
        setSummary(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);
  const getScoreClass = (score: number) => {
    if (score < 60) return 'red';
    if (score < 80) return 'yellow';
    return 'green';
  };
  const getTestTypePill = (type: string) => {
    const colors: Record<string, string> = {
      unit: 'pill-blue', integration: 'pill-purple', e2e: 'pill-teal',
      visual: 'pill-pink', performance: 'pill-orange', accessibility: 'pill-green', security: 'pill-red'
    };
    return colors[type] || 'pill-gray';
  };
  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="empty-state"><p>Error: {error}</p></div>;
  if (!summary) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/waves')}>
          <div className="stat-label">Total Waves</div>
          <div className="stat-value">{summary.total_waves}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/waves?status=in_progress')}>
          <div className="stat-label">In Progress</div>
          <div className="stat-value">{summary.waves_in_progress}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/waves?status=completed')}>
          <div className="stat-label">Completed Waves</div>
          <div className="stat-value">{summary.waves_completed}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/applications')}>
          <div className="stat-label">Total Applications</div>
          <div className="stat-value">{summary.total_applications}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/applications?status=deployed')}>
          <div className="stat-label">Apps Deployed</div>
          <div className="stat-value">{summary.applications_deployed}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/applications?status=testing')}>
          <div className="stat-label">Apps Testing</div>
          <div className="stat-value">{summary.applications_testing}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/applications?status=migrating')}>
          <div className="stat-label">Apps Migrating</div>
          <div className="stat-value">{summary.applications_migrating}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Avg Test Coverage</div>
          <div className="stat-value">
            <span className="score-indicator">
              <span className={`score-dot ${getScoreClass(summary.average_test_coverage)}`}></span>
              {summary.average_test_coverage.toFixed(1)}%
            </span>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Avg Lighthouse Score</div>
          <div className="stat-value">
            <span className="score-indicator">
              <span className={`score-dot ${getScoreClass(summary.average_lighthouse_score)}`}></span>
              {summary.average_lighthouse_score.toFixed(0)}
            </span>
          </div>
        </div>
      </div>
      <div className="card">
        <div className="card-header">Recent Test Results</div>
        <div className="card-body">
          {summary.recent_test_results.length === 0 ? (
            <div className="empty-state"><p>No recent test results</p></div>
          ) : (
            <div className="table-container">
              <table>
                <thead>
                  <tr>
                    <th>Application</th>
                    <th>Type</th>
                    <th>Passed</th>
                    <th>Failed</th>
                    <th>Pass Rate</th>
                    <th>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {summary.recent_test_results.map((result: TestResultResponse) => (
                    <tr key={result.id} onClick={() => navigate('/test-results')} style={{ cursor: 'pointer' }}>
                      <td>{result.application_name}</td>
                      <td><span className={`pill ${getTestTypePill(result.test_type)}`}>{result.test_type}</span></td>
                      <td>{result.tests_passed}</td>
                      <td>{result.tests_failed}</td>
                      <td>
                        <span className="score-indicator">
                          <span className={`score-dot ${getScoreClass(result.pass_rate)}`}></span>
                          {result.pass_rate.toFixed(1)}%
                        </span>
                      </td>
                      <td>{new Date(result.run_date).toLocaleDateString()}</td>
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