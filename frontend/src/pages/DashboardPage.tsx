import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_summary } from '../api-client';
import type { DashboardSummary, DeploymentResponse } from '../types';

function formatDuration(seconds: number | null): string {
  if (seconds === null) return '-';
  if (seconds < 60) return `${seconds}s`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ${seconds % 60}s`;
  return `${Math.floor(seconds / 3600)}h ${Math.floor((seconds % 3600) / 60)}m`;
}

function getStatusPill(status: string): string {
  const map: Record<string, string> = {
    queued: 'pill-gray', running: 'pill-blue', success: 'pill-green', failed: 'pill-red', rolled_back: 'pill-orange'
  };
  return map[status] || 'pill-gray';
}

export default function DashboardPage() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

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
  if (error) return <div className="card" style={{ color: 'var(--color-error)' }}>Error: {error}</div>;
  if (!summary) return null;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Dashboard</h1>
      </div>
      <div className="stats-grid">
        <div className="stat-card migrated" onClick={() => navigate('/applications?status=migrated')}>
          <div className="stat-label">Migrated</div>
          <div className="stat-value">{summary.migrated_applications}</div>
        </div>
        <div className="stat-card in-progress" onClick={() => navigate('/applications?status=in_progress')}>
          <div className="stat-label">In Progress</div>
          <div className="stat-value">{summary.in_progress_applications}</div>
        </div>
        <div className="stat-card pending" onClick={() => navigate('/applications?status=pending')}>
          <div className="stat-label">Pending</div>
          <div className="stat-value">{summary.pending_applications}</div>
        </div>
        <div className="stat-card failed" onClick={() => navigate('/applications?status=failed')}>
          <div className="stat-label">Failed</div>
          <div className="stat-value">{summary.failed_applications}</div>
        </div>
      </div>
      <div className="stats-grid" style={{ marginBottom: '1.5rem' }}>
        <div className="card">
          <div className="stat-label">Total Applications</div>
          <div className="stat-value">{summary.total_applications}</div>
        </div>
        <div className="card">
          <div className="stat-label">Total Data Size</div>
          <div className="stat-value">{summary.total_data_size_gb.toFixed(2)} GB</div>
        </div>
        <div className="card">
          <div className="stat-label">Waves (Active/Total)</div>
          <div className="stat-value">{summary.active_waves}/{summary.total_waves}</div>
        </div>
        <div className="card">
          <div className="stat-label">Overall Progress</div>
          <div className="stat-value">{summary.overall_progress_percent}%</div>
          <div className="progress-bar" style={{ marginTop: '0.5rem' }}>
            <div className="progress-fill" style={{ width: `${summary.overall_progress_percent}%` }} />
          </div>
        </div>
      </div>
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Recent Deployments</h2>
          <button className="btn btn-secondary btn-sm" onClick={() => navigate('/deployments')}>View All Deployments</button>
        </div>
        {summary.recent_deployments.length === 0 ? (
          <div className="empty-state"><p>No recent deployments</p></div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Deployment</th>
                <th>Application</th>
                <th>Type</th>
                <th>Status</th>
                <th>Duration</th>
              </tr>
            </thead>
            <tbody>
              {summary.recent_deployments.map((d: DeploymentResponse) => (
                <tr key={d.id} onClick={() => navigate(`/deployments/${d.id}`)}>
                  <td>{d.deployment_number}</td>
                  <td>{d.application_code} - {d.application_name}</td>
                  <td>{d.deployment_type.replace('_', ' ')}</td>
                  <td><span className={`pill ${getStatusPill(d.status)}`}>{d.status.replace('_', ' ')}</span></td>
                  <td>{formatDuration(d.duration_seconds)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}