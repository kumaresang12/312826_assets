import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStats, BuildResponse } from '../types';
function formatDuration(seconds: number | null): string {
  if (seconds === null) return '-';
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}
function formatDate(date: string | null): string {
  if (!date) return '-';
  return new Date(date).toLocaleString();
}
function getBuildStatusClass(status: string): string {
  const map: Record<string, string> = {
    pending: 'pill-pending',
    running: 'pill-running',
    success: 'pill-success',
    failed: 'pill-failed',
    cancelled: 'pill-cancelled',
  };
  return map[status] || 'pill-gray';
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
  if (error) return <div className="toast error">{error}</div>;
  if (!stats) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
      </div>
      <div className="stats-grid">
        <div className="card stat-card" onClick={() => navigate('/pipelines')}>
          <div className="stat-label">Total Pipelines</div>
          <div className="stat-value">{stats.total_pipelines}</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/pipelines?status=active')}>
          <div className="stat-label">Active Pipelines</div>
          <div className="stat-value success">{stats.active_pipelines}</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/builds?status=running')}>
          <div className="stat-label">Running Builds</div>
          <div className="stat-value info">{stats.running_builds}</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/builds?status=failed')}>
          <div className="stat-label">Failed Today</div>
          <div className="stat-value error">{stats.failed_builds_today}</div>
        </div>
        <div className="card stat-card">
          <div className="stat-label">Builds Today</div>
          <div className="stat-value">{stats.total_builds_today}</div>
        </div>
        <div className="card stat-card">
          <div className="stat-label">Success Rate</div>
          <div className="stat-value success">{stats.success_rate.toFixed(1)}%</div>
        </div>
      </div>
      <div className="card">
        <div style={{ padding: '1rem', borderBottom: '1px solid var(--color-border)' }}>
          <h2 style={{ fontSize: '1rem', fontWeight: '600' }}>Recent Builds</h2>
        </div>
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Build</th>
                <th>Pipeline</th>
                <th>Status</th>
                <th>Duration</th>
                <th>Created</th>
              </tr>
            </thead>
            <tbody>
              {stats.recent_builds.map((build: BuildResponse) => (
                <tr
                  key={build.id}
                  className="clickable"
                  onClick={() => navigate(`/builds/${build.id}`)}
                >
                  <td>{build.build_number}</td>
                  <td>{build.pipeline_name}</td>
                  <td><span className={`pill ${getBuildStatusClass(build.status)}`}>{build.status}</span></td>
                  <td>{formatDuration(build.duration_seconds)}</td>
                  <td>{formatDate(build.created_at)}</td>
                </tr>
              ))}
              {stats.recent_builds.length === 0 && (
                <tr><td colSpan={5} style={{ textAlign: 'center', padding: '2rem' }}>No recent builds</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}