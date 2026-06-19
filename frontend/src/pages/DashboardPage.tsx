import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_summary } from '../api-client';
import type { DashboardSummary, ExecutionResponse } from '../types';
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
  const formatDate = (d: string | null) => d ? new Date(d).toLocaleString() : '-';
  const getStatusClass = (status: string) => `status-badge status-${status}`;
  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="error-message">{error}</div>;
  if (!summary) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/resources')}>
          <div className="stat-value">{summary.total_resources}</div>
          <div className="stat-label">Total Resources</div>
        </div>
        <div className="stat-card success" onClick={() => navigate('/resources?status=active')}>
          <div className="stat-value">{summary.active_resources}</div>
          <div className="stat-label">Active Resources</div>
        </div>
        <div className="stat-card error" onClick={() => navigate('/resources?status=failed')}>
          <div className="stat-value">{summary.failed_resources}</div>
          <div className="stat-label">Failed Resources</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/pipelines')}>
          <div className="stat-value">{summary.total_pipelines}</div>
          <div className="stat-label">Total Pipelines</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/pipelines?status=running')}>
          <div className="stat-value">{summary.running_pipelines}</div>
          <div className="stat-label">Running Pipelines</div>
        </div>
      </div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="card-header">Resources by Type</div>
        <div className="card-body">
          <div className="resources-by-type">
            <div className="type-card">
              <div className="type-count">{summary.resources_by_type.network}</div>
              <div className="type-label">Network</div>
            </div>
            <div className="type-card">
              <div className="type-count">{summary.resources_by_type.compute}</div>
              <div className="type-label">Compute</div>
            </div>
            <div className="type-card">
              <div className="type-count">{summary.resources_by_type.storage}</div>
              <div className="type-label">Storage</div>
            </div>
            <div className="type-card">
              <div className="type-count">{summary.resources_by_type.security}</div>
              <div className="type-label">Security</div>
            </div>
          </div>
        </div>
      </div>
      <div className="card">
        <div className="card-header">Recent Executions</div>
        <div className="card-body">
          {summary.recent_executions.length === 0 ? (
            <div className="empty-state">No recent executions</div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Execution #</th>
                  <th>Pipeline</th>
                  <th>Status</th>
                  <th>Started</th>
                  <th>Duration</th>
                </tr>
              </thead>
              <tbody>
                {summary.recent_executions.map((exec: ExecutionResponse) => (
                  <tr key={exec.id} onClick={() => navigate(`/executions/${exec.id}`)} style={{ cursor: 'pointer' }}>
                    <td>{exec.execution_number}</td>
                    <td>{exec.pipeline_name}</td>
                    <td><span className={getStatusClass(exec.status)}>{exec.status}</span></td>
                    <td>{formatDate(exec.started_at)}</td>
                    <td>{exec.duration_seconds != null ? `${exec.duration_seconds}s` : '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}