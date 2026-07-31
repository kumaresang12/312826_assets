import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_summary } from '../api-client';
import type { DashboardSummary, ExecutionResponse } from '../types';

function getStatusPill(status: string) {
  const map: Record<string, string> = {
    pending: 'pill-yellow',
    running: 'pill-blue',
    completed: 'pill-green',
    failed: 'pill-red',
    cancelled: 'pill-gray',
  };
  return <span className={`pill ${map[status] || 'pill-gray'}`}>{status}</span>;
}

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

  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="empty-state"><div className="empty-state-title">Error</div><p>{error}</p></div>;
  if (!summary) return null;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
      </div>
      <div className="stats-grid">
        <div className="card stat-card" onClick={() => navigate('/scenarios')}>
          <div className="stat-label">Total Scenarios</div>
          <div className="stat-value">{summary.total_scenarios}</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/executions?status=running')}>
          <div className="stat-label">Active Executions</div>
          <div className="stat-value">{summary.active_executions}</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/executions')}>
          <div className="stat-label">Executions Today</div>
          <div className="stat-value">{summary.executions_today}</div>
        </div>
        <div className="card stat-card">
          <div className="stat-label">Avg Response Time</div>
          <div className="stat-value">{summary.avg_response_time_ms?.toFixed(1) || 0} ms</div>
        </div>
        <div className="card stat-card">
          <div className="stat-label">Total Executions</div>
          <div className="stat-value">{summary.total_executions}</div>
        </div>
        <div className="card stat-card">
          <div className="stat-label">Requests Today</div>
          <div className="stat-value">{summary.total_requests_today.toLocaleString()}</div>
        </div>
      </div>
      <div className="card">
        <div style={{ padding: '1rem', borderBottom: '1px solid var(--color-border)' }}>
          <h2 className="section-title" style={{ margin: 0 }}>Recent Executions</h2>
        </div>
        {summary.recent_executions.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-title">No recent executions</div>
            <p>Start a test execution to see results here</p>
          </div>
        ) : (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Scenario</th>
                  <th>Status</th>
                  <th>Virtual Users</th>
                  <th>Started</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {summary.recent_executions.map((exec: ExecutionResponse) => (
                  <tr key={exec.id}>
                    <td>{exec.name || '-'}</td>
                    <td>{exec.scenario_name}</td>
                    <td>{getStatusPill(exec.status)}</td>
                    <td>{exec.virtual_users}</td>
                    <td>{exec.started_at ? new Date(exec.started_at).toLocaleString() : '-'}</td>
                    <td>
                      <button className="btn btn-sm btn-secondary" onClick={() => navigate(`/executions/${exec.id}`)}>
                        View
                      </button>
                    </td>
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