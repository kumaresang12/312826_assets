import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_summary } from '../api-client';
import type { DashboardSummary, TestExecution } from '../types';
function formatDate(d: string): string {
  const date = new Date(d);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) + ' ' + date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
}
function formatDuration(ms: number | null): string {
  if (ms === null) return '—';
  return (ms / 1000).toFixed(1) + 's';
}
function getResultPill(result: string): string {
  switch (result) {
    case 'passed': return 'pill-green';
    case 'failed': return 'pill-red';
    case 'blocked': return 'pill-orange';
    case 'skipped': return 'pill-gray';
    default: return 'pill-gray';
  }
}
export default function DashboardPage() {
  const navigate = useNavigate();
  const [data, setData] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      try {
        const res = await get_dashboard_summary();
        setData(res);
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
  if (!data) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
      </div>
      <div className="stats-grid">
        <div className="card stat-card" onClick={() => navigate('/test-suites')}>
          <div className="stat-value">{data.total_test_suites}</div>
          <div className="stat-label">Total Test Suites</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/test-cases')}>
          <div className="stat-value">{data.total_test_cases}</div>
          <div className="stat-label">Total Test Cases</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/test-executions')}>
          <div className="stat-value">{data.total_executions}</div>
          <div className="stat-label">Total Executions</div>
        </div>
        <div className="card stat-card no-click">
          <div className="stat-value">{data.pass_rate_percentage.toFixed(1)}%</div>
          <div className="stat-label">Pass Rate</div>
        </div>
      </div>
      <div className="stats-grid">
        <div className="card">
          <div className="stat-value" style={{ color: 'var(--green)' }}>{data.passed_count}</div>
          <div className="stat-label">Passed</div>
        </div>
        <div className="card">
          <div className="stat-value" style={{ color: 'var(--red)' }}>{data.failed_count}</div>
          <div className="stat-label">Failed</div>
        </div>
        <div className="card">
          <div className="stat-value" style={{ color: 'var(--orange)' }}>{data.blocked_count}</div>
          <div className="stat-label">Blocked</div>
        </div>
        <div className="card">
          <div className="stat-value" style={{ color: 'var(--gray)' }}>{data.skipped_count}</div>
          <div className="stat-label">Skipped</div>
        </div>
      </div>
      <div className="card">
        <h2 style={{ marginBottom: '16px', fontSize: '18px' }}>Recent Executions</h2>
        {data.recent_executions.length === 0 ? (
          <div className="empty-state"><p>No recent executions.</p></div>
        ) : (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Execution #</th>
                  <th>Test Case</th>
                  <th>Result</th>
                  <th>Duration</th>
                  <th>Executed At</th>
                </tr>
              </thead>
              <tbody>
                {data.recent_executions.map((exec: TestExecution) => (
                  <tr key={exec.id} onClick={() => navigate(`/test-cases/${exec.test_case_id}`)} style={{ cursor: 'pointer' }}>
                    <td>{exec.execution_number}</td>
                    <td>{exec.test_case_title}</td>
                    <td><span className={`pill ${getResultPill(exec.result)}`}>{exec.result}</span></td>
                    <td>{formatDuration(exec.duration_ms)}</td>
                    <td>{formatDate(exec.executed_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}