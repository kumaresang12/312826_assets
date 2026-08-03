import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_summary, list_deployments } from '../api-client';
import type { DashboardSummary, DeploymentResponse } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [recentDeployments, setRecentDeployments] = useState<DeploymentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const [summaryData, deploymentsData] = await Promise.all([
          get_dashboard_summary(),
          list_deployments({ page_size: 5, sort_by: 'created_at', order: 'desc' })
        ]);
        setSummary(summaryData);
        setRecentDeployments(deploymentsData.items);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);
  const getStatusClass = (status: string) => {
    const map: Record<string, string> = {
      pending: 'pill-gray',
      in_progress: 'pill-blue',
      completed: 'pill-green',
      rolled_back: 'pill-orange',
      failed: 'pill-red'
    };
    return map[status] || 'pill-gray';
  };
  const formatDate = (d: string) => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  if (loading) {
    return <div className="loading"><div className="spinner"></div>Loading dashboard...</div>;
  }
  if (error) {
    return <div className="empty-state"><div className="empty-state-title">Error loading dashboard</div><p>{error}</p></div>;
  }
  if (!summary) return null;
  return (
    <div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/deployments')}>
          <div className="stat-label">Total Deployments</div>
          <div className="stat-value">{summary.total_deployments}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/deployments?status=in_progress')}>
          <div className="stat-label">Active Deployments</div>
          <div className="stat-value" style={{ color: 'var(--primary)' }}>{summary.active_deployments}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/deployments?status=completed')}>
          <div className="stat-label">Completed</div>
          <div className="stat-value success">{summary.completed_deployments}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/deployments?status=failed')}>
          <div className="stat-label">Failed</div>
          <div className="stat-value danger">{summary.failed_deployments}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/incidents?status=open')}>
          <div className="stat-label">Open Incidents</div>
          <div className="stat-value warning">{summary.open_incidents}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/incidents?severity=P0')}>
          <div className="stat-label">P0 Incidents</div>
          <div className="stat-value danger">{summary.p0_incidents}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/incidents?severity=P1')}>
          <div className="stat-label">P1 Incidents</div>
          <div className="stat-value warning">{summary.p1_incidents}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Traffic Rollout</div>
          <div className="stat-value">{summary.current_traffic_percentage}%</div>
        </div>
      </div>
      <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
        <div className="stat-card">
          <div className="stat-label">Latest TTI</div>
          <div className="stat-value">{summary.latest_tti !== null ? `${summary.latest_tti}ms` : 'N/A'}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Bundle Size</div>
          <div className="stat-value">{summary.latest_bundle_size !== null ? `${summary.latest_bundle_size}KB` : 'N/A'}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Error Rate</div>
          <div className="stat-value">{summary.latest_error_rate !== null ? `${summary.latest_error_rate}%` : 'N/A'}</div>
        </div>
      </div>
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Recent Deployments</h3>
          <button className="btn btn-secondary btn-sm" onClick={() => navigate('/deployments')}>View All</button>
        </div>
        <div className="card-body" style={{ padding: 0 }}>
          {recentDeployments.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-title">No deployments found</div>
              <button className="btn btn-primary" style={{ marginTop: 12 }} onClick={() => navigate('/deployments')}>Create Deployment</button>
            </div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Deployment</th>
                  <th>Version</th>
                  <th>Environment</th>
                  <th>Status</th>
                  <th>Traffic</th>
                  <th>Scheduled</th>
                </tr>
              </thead>
              <tbody>
                {recentDeployments.map(d => (
                  <tr key={d.id} onClick={() => navigate(`/deployments/${d.id}`)} style={{ cursor: 'pointer' }}>
                    <td>{d.deployment_number}</td>
                    <td><strong>{d.version}</strong></td>
                    <td><span className="pill pill-gray">{d.environment}</span></td>
                    <td><span className={`pill ${getStatusClass(d.status)}`}>{d.status.replace('_', ' ')}</span></td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <div className="progress-bar">
                          <div className="progress-fill" style={{ width: `${d.traffic_percentage}%` }}></div>
                        </div>
                        <span style={{ fontSize: 13 }}>{d.traffic_percentage}%</span>
                      </div>
                    </td>
                    <td>{formatDate(d.scheduled_at)}</td>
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