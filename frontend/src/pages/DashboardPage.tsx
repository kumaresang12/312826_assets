import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_summary } from '../api-client';
import type { DashboardSummaryResponse } from '../types';
export default function DashboardPage() {
  const [data, setData] = useState<DashboardSummaryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();
  useEffect(() => {
    const load = async () => {
      try {
        const result = await get_dashboard_summary();
        setData(result);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);
  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="empty-state">Error: {error}</div>;
  if (!data) return null;
  const formatDate = (d: string | null) => d ? new Date(d).toLocaleDateString() : '-';
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Dashboard</h1>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/deployments')}>
          <div className="stat-value">{data.total_deployments}</div>
          <div className="stat-label">Total Deployments</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/deployments?status=in_progress')}>
          <div className="stat-value">{data.active_deployments}</div>
          <div className="stat-label">Active Deployments</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/deployments?status=completed')}>
          <div className="stat-value">{data.completed_deployments}</div>
          <div className="stat-label">Completed</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/deployments?status=failed')}>
          <div className="stat-value">{data.failed_deployments}</div>
          <div className="stat-label">Failed</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/environments')}>
          <div className="stat-value">{data.total_environments}</div>
          <div className="stat-label">Total Environments</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{data.healthy_environments}</div>
          <div className="stat-label">Healthy Environments</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{data.validation_pass_rate?.toFixed(1) ?? 0}%</div>
          <div className="stat-label">Validation Pass Rate</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{data.avg_deployment_time_minutes} min</div>
          <div className="stat-label">Avg Deployment Time</div>
        </div>
      </div>
      <div className="card" style={{ marginBottom: 24 }}>
        <div className="card-header">Recent Deployments</div>
        <div className="card-body">
          {data.recent_deployments.length === 0 ? (
            <div className="empty-state">No recent deployments</div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Number</th>
                  <th>Name</th>
                  <th>Environment</th>
                  <th>Status</th>
                  <th>Traffic</th>
                  <th>Created</th>
                </tr>
              </thead>
              <tbody>
                {data.recent_deployments.map(d => (
                  <tr key={d.id} onClick={() => navigate(`/deployments/${d.id}`)} style={{ cursor: 'pointer' }}>
                    <td>{d.deployment_number}</td>
                    <td>{d.name}</td>
                    <td>{d.environment_name}</td>
                    <td><span className={`pill pill-${d.status}`}>{d.status}</span></td>
                    <td>
                      <div className="traffic-control">
                        <div className="progress-bar" style={{ width: 60 }}>
                          <div className="progress-fill" style={{ width: `${d.traffic_percentage}%` }} />
                        </div>
                        <span className="traffic-value">{d.traffic_percentage}%</span>
                      </div>
                    </td>
                    <td>{formatDate(d.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
      <div className="card">
        <div className="card-header">Environment Health</div>
        <div className="card-body">
          {data.environment_health.length === 0 ? (
            <div className="empty-state">No environments configured</div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Type</th>
                  <th>Status</th>
                  <th>Uptime</th>
                  <th>Avg Response</th>
                </tr>
              </thead>
              <tbody>
                {data.environment_health.map(e => (
                  <tr key={e.id} onClick={() => navigate(`/environments/${e.id}`)} style={{ cursor: 'pointer' }}>
                    <td>{e.name}</td>
                    <td><span className={`pill pill-${e.type}`}>{e.type}</span></td>
                    <td><span className={`pill pill-${e.status}`}>{e.status}</span></td>
                    <td>{e.uptime_percentage !== null ? `${e.uptime_percentage.toFixed(2)}%` : '-'}</td>
                    <td>{e.avg_response_time_ms !== null ? `${e.avg_response_time_ms}ms` : '-'}</td>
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