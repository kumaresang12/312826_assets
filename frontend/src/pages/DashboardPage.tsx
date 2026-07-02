import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStats, Execution } from '../types';
function formatDuration(seconds: number | null): string {
  if (seconds === null) return '-';
  if (seconds < 1) return '< 1s';
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}
function getStatusClass(status: string): string {
  const map: Record<string, string> = { active: 'pill-active', running: 'pill-running', completed: 'pill-completed', paused: 'pill-paused', error: 'pill-error', failed: 'pill-failed', cancelled: 'pill-cancelled' };
  return map[status] || 'pill-info';
}
export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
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
  useEffect(() => { loadStats(); }, []);
  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="card" style={{ color: 'var(--color-error)' }}>Error: {error}</div>;
  if (!stats) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <button className="btn btn-secondary" onClick={loadStats}>🔄 Refresh</button>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/pipelines')}>
          <div className="stat-value">{stats.total_pipelines}</div>
          <div className="stat-label">Total Pipelines</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/pipelines?status=active')}>
          <div className="stat-value" style={{ color: 'var(--color-success)' }}>{stats.active_pipelines}</div>
          <div className="stat-label">Active Pipelines</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/pipelines?status=paused')}>
          <div className="stat-value" style={{ color: 'var(--color-warning)' }}>{stats.paused_pipelines}</div>
          <div className="stat-label">Paused Pipelines</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/pipelines?status=error')}>
          <div className="stat-value" style={{ color: 'var(--color-error)' }}>{stats.error_pipelines}</div>
          <div className="stat-label">Error Pipelines</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.total_executions_today}</div>
          <div className="stat-label">Executions Today</div>
        </div>
        <div className="stat-card">
          <div className="stat-value" style={{ color: 'var(--color-success)' }}>{stats.successful_executions_today}</div>
          <div className="stat-label">Successful Today</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/executions?status=failed')}>
          <div className="stat-value" style={{ color: 'var(--color-error)' }}>{stats.failed_executions_today}</div>
          <div className="stat-label">Failed Today</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.total_records_synced_today.toLocaleString()}</div>
          <div className="stat-label">Records Synced Today</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.validation_pass_rate.toFixed(1)}%</div>
          <div className="stat-label">Validation Pass Rate</div>
        </div>
      </div>
      <div className="card">
        <h2 className="section-title">Recent Executions</h2>
        {stats.recent_executions.length === 0 ? (
          <div className="empty-state"><p>No recent executions</p></div>
        ) : (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Execution #</th>
                  <th>Pipeline</th>
                  <th>Status</th>
                  <th>Started</th>
                  <th>Duration</th>
                  <th>Records</th>
                </tr>
              </thead>
              <tbody>
                {stats.recent_executions.map((exec: Execution) => (
                  <tr key={exec.id} onClick={() => navigate(`/executions/${exec.id}`)} style={{ cursor: 'pointer' }}>
                    <td>{exec.execution_number}</td>
                    <td>{exec.pipeline_name}</td>
                    <td><span className={`pill ${getStatusClass(exec.status)}`}>{exec.status}</span></td>
                    <td>{new Date(exec.started_at).toLocaleString()}</td>
                    <td>{formatDuration(exec.duration_seconds)}</td>
                    <td>{exec.records_loaded.toLocaleString()}</td>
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