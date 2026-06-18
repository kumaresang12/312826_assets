import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStats, Deployment } from '../types';

function getDeploymentStatusPill(status: string) {
  const map: Record<string, string> = { pending: 'pill-gray', building: 'pill-blue', deploying: 'pill-blue', succeeded: 'pill-green', failed: 'pill-red', rolled_back: 'pill-yellow' };
  return <span className={`pill ${map[status] || 'pill-gray'}`}>{status.replace('_', ' ')}</span>;
}

function getEnvPill(env: string) {
  const map: Record<string, string> = { dev: 'pill-gray', staging: 'pill-yellow', production: 'pill-green' };
  return <span className={`pill ${map[env] || 'pill-gray'}`}>{env}</span>;
}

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
  if (error) return <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>;
  if (!stats) return null;

  return (
    <div>
      <div className="page-header">
        <h2>Migration Dashboard</h2>
      </div>
      <div className="stats-grid">
        <div className="stat-card primary" onClick={() => navigate('/applications')}>
          <div className="label">Total Applications</div>
          <div className="value">{stats.total_applications}</div>
        </div>
        <div className="stat-card success" onClick={() => navigate('/applications?status=migrated')}>
          <div className="label">Migrated</div>
          <div className="value">{stats.migrated_applications}</div>
        </div>
        <div className="stat-card warning" onClick={() => navigate('/applications?status=in_progress')}>
          <div className="label">In Progress</div>
          <div className="value">{stats.in_progress_applications}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/applications?status=pending')}>
          <div className="label">Pending</div>
          <div className="value">{stats.pending_applications}</div>
        </div>
        <div className="stat-card danger" onClick={() => navigate('/applications?status=failed')}>
          <div className="label">Failed</div>
          <div className="value">{stats.failed_applications}</div>
        </div>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/waves')}>
          <div className="label">Total Waves</div>
          <div className="value">{stats.total_waves}</div>
        </div>
        <div className="stat-card primary" onClick={() => navigate('/waves?status=in_progress')}>
          <div className="label">Active Waves</div>
          <div className="value">{stats.active_waves}</div>
        </div>
        <div className="stat-card success" onClick={() => navigate('/waves?status=completed')}>
          <div className="label">Completed Waves</div>
          <div className="value">{stats.completed_waves}</div>
        </div>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/deployments')}>
          <div className="label">Total Deployments</div>
          <div className="value">{stats.total_deployments}</div>
        </div>
        <div className="stat-card success">
          <div className="label">Successful</div>
          <div className="value">{stats.successful_deployments}</div>
        </div>
        <div className="stat-card danger">
          <div className="label">Failed Deployments</div>
          <div className="value">{stats.failed_deployments}</div>
        </div>
      </div>
      <h3 className="section-title">Recent Deployments</h3>
      <div className="card">
        {stats.recent_deployments.length === 0 ? (
          <div className="empty-state"><p>No recent deployments</p></div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Application</th>
                <th>Environment</th>
                <th>Status</th>
                <th>Image Tag</th>
                <th>Started</th>
              </tr>
            </thead>
            <tbody>
              {stats.recent_deployments.map((d: Deployment) => (
                <tr key={d.id} onClick={() => navigate('/deployments')}>
                  <td>{d.application_name}</td>
                  <td>{getEnvPill(d.environment)}</td>
                  <td>{getDeploymentStatusPill(d.status)}</td>
                  <td>{d.image_tag}</td>
                  <td>{d.started_at ? new Date(d.started_at).toLocaleString() : '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}