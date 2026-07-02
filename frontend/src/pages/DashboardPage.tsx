import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStats, Execution } from '../types';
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
  const formatDuration = (seconds: number | null) => {
    if (seconds === null) return '-';
    if (seconds >= 60) return `${Math.floor(seconds / 60)}m ${seconds % 60}s`;
    return `${seconds}s`;
  };
  const getStatusPill = (status: string) => {
    const colors: Record<string, string> = {
      running: 'pill-blue', completed: 'pill-green', failed: 'pill-red', cancelled: 'pill-gray'
    };
    return <span className={`pill ${colors[status] || 'pill-gray'}`}>{status}</span>;
  };
  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>;
  if (!stats) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/pipelines')}>
          <div className="stat-label">Total Pipelines</div>
          <div className="stat-value">{stats.total_pipelines}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/pipelines?status=active')}>
          <div className="stat-label">Active Pipelines</div>
          <div className="stat-value" style={{ color: 'var(--success)' }}>{stats.active_pipelines}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/pipelines?status=error')}>
          <div className="stat-label">Pipelines with Errors</div>
          <div className="stat-value" style={{ color: 'var(--danger)' }}>{stats.pipelines_with_errors}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Executions Today</div>
          <div className="stat-value">{stats.total_executions_today}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Successful Today</div>
          <div className="stat-value" style={{ color: 'var(--success)' }}>{stats.successful_executions_today}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Failed Today</div>
          <div className="stat-value" style={{ color: 'var(--danger)' }}>{stats.failed_executions_today}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Records Synced</div>
          <div className="stat-value">{stats.total_records_synced.toLocaleString()}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Validation Pass Rate</div>
          <div className="stat-value">{stats.validation_pass_rate.toFixed(1)}%</div>
        </div>
      </div>
      <div className="card">
        <h2 className="section-title">Recent Executions</h2>
        {stats.recent_executions.length === 0 ? (
          <div className="empty-state"><p>No recent executions.</p></div>
        ) : (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Pipeline</th>
                  <th>Status</th>
                  <th>Started</th>
                  <th>Duration</th>
                  <th>Records</th>
                </tr>
              </thead>
              <tbody>
                {stats.recent_executions.map((ex: Execution) => (
                  <tr key={ex.id} onClick={() => navigate(`/executions/${ex.id}`)} style={{ cursor: 'pointer' }}>
                    <td>{ex.pipeline_name}</td>
                    <td>{getStatusPill(ex.status)}</td>
                    <td>{new Date(ex.started_at).toLocaleString()}</td>
                    <td>{formatDuration(ex.duration_seconds)}</td>
                    <td>{ex.records_processed.toLocaleString()}</td>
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