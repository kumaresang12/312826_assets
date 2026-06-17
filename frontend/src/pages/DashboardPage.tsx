import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_summary } from '../api-client';
import type { DashboardSummary, ExecutionResponse } from '../types';
function getExecutionStatusPill(status: string) {
  const styles: Record<string, string> = {
    pending: 'pill pill-gray',
    running: 'pill pill-blue',
    success: 'pill pill-green',
    failed: 'pill pill-red',
    rolled_back: 'pill pill-orange'
  };
  return <span className={styles[status] || 'pill pill-gray'}>{status.replace('_', ' ')}</span>;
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
  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="error-message">{error}</div>;
  if (!summary) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Dashboard</h1>
      </div>
      <div className="stats-grid">
        <div className="stat-card primary" onClick={() => navigate('/applications')}>
          <div className="stat-value">{summary.total_applications}</div>
          <div className="stat-label">Total Applications</div>
        </div>
        <div className="stat-card success" onClick={() => navigate('/applications?status=migrated')}>
          <div className="stat-value">{summary.migrated_applications}</div>
          <div className="stat-label">Migrated</div>
        </div>
        <div className="stat-card warning" onClick={() => navigate('/applications?status=in_progress')}>
          <div className="stat-value">{summary.in_progress_applications}</div>
          <div className="stat-label">In Progress</div>
        </div>
        <div className="stat-card danger" onClick={() => navigate('/applications?status=failed')}>
          <div className="stat-value">{summary.failed_applications}</div>
          <div className="stat-label">Failed</div>
        </div>
      </div>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-value">{summary.not_started_applications}</div>
          <div className="stat-label">Not Started</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{summary.total_waves}</div>
          <div className="stat-label">Total Waves</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{summary.active_waves}</div>
          <div className="stat-label">Active Waves</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{summary.completed_waves}</div>
          <div className="stat-label">Completed Waves</div>
        </div>
      </div>
      <div className="card">
        <div className="card-header">Recent Executions</div>
        <div className="card-body">
          {summary.recent_executions.length === 0 ? (
            <div className="empty-state">No recent executions</div>
          ) : (
            <div className="table-container">
              <table>
                <thead>
                  <tr>
                    <th>Execution #</th>
                    <th>Application</th>
                    <th>Status</th>
                    <th>Started</th>
                  </tr>
                </thead>
                <tbody>
                  {summary.recent_executions.map((exec: ExecutionResponse) => (
                    <tr key={exec.id} style={{ cursor: 'pointer' }} onClick={() => navigate('/executions')}>
                      <td>{exec.execution_number}</td>
                      <td>{exec.application_name}</td>
                      <td>{getExecutionStatusPill(exec.status)}</td>
                      <td>{exec.started_at ? new Date(exec.started_at).toLocaleString() : '-'}</td>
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