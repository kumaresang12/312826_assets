import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_summary } from '../api-client';
import type { DashboardSummary } from '../types';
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
      } catch (e) { setError((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, []);
  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!summary) return null;
  const getAppStatusPill = (status: string) => {
    const colors: Record<string, string> = { pending: 'pill-gray', in_progress: 'pill-blue', migrated: 'pill-green', validated: 'pill-teal', failed: 'pill-red' };
    return colors[status] || 'pill-gray';
  };
  const getDeployStatusPill = (status: string) => {
    const colors: Record<string, string> = { queued: 'pill-gray', running: 'pill-blue', succeeded: 'pill-green', failed: 'pill-red', rolled_back: 'pill-orange' };
    return colors[status] || 'pill-gray';
  };
  const getValidationStatusPill = (status: string) => {
    const colors: Record<string, string> = { pending: 'pill-gray', running: 'pill-blue', passed: 'pill-green', failed: 'pill-red' };
    return colors[status] || 'pill-gray';
  };
  return (
    <div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/applications')}>
          <div className="stat-label">Total Applications</div>
          <div className="stat-value primary">{summary.total_applications}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/applications?status=migrated')}>
          <div className="stat-label">Migrated</div>
          <div className="stat-value success">{summary.applications_by_status.migrated}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/waves')}>
          <div className="stat-label">Total Waves</div>
          <div className="stat-value primary">{summary.total_waves}</div>
        </div>
        <div className="stat-card no-hover">
          <div className="stat-label">Total Data Volume</div>
          <div className="stat-value">{summary.total_data_volume_gb.toFixed(2)} GB</div>
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '24px' }}>
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Applications by Status</h3>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {Object.entries(summary.applications_by_status).map(([status, count]) => (
              <div key={status} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className={`pill ${getAppStatusPill(status)}`}>{status.replace('_', ' ')}</span>
                <span style={{ fontWeight: 600 }}>{count}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Waves by Status</h3>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {Object.entries(summary.waves_by_status).map(([status, count]) => (
              <div key={status} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className={`pill ${status === 'planned' ? 'pill-gray' : status === 'in_progress' ? 'pill-blue' : status === 'completed' ? 'pill-green' : 'pill-yellow'}`}>
                  {status.replace('_', ' ')}
                </span>
                <span style={{ fontWeight: 600 }}>{count}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '24px', marginTop: '24px' }}>
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Recent Deployments</h3>
          </div>
          {summary.recent_deployments.length === 0 ? (
            <div className="empty-state"><p>No recent deployments</p></div>
          ) : (
            <div className="table-container">
              <table>
                <thead>
                  <tr><th>Application</th><th>Type</th><th>Status</th></tr>
                </thead>
                <tbody>
                  {summary.recent_deployments.slice(0, 5).map(d => (
                    <tr key={d.id} onClick={() => navigate('/deployments')} style={{ cursor: 'pointer' }}>
                      <td>{d.application_name}</td>
                      <td>{d.deployment_type.replace('_', ' ')}</td>
                      <td><span className={`pill ${getDeployStatusPill(d.status)}`}>{d.status.replace('_', ' ')}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Recent Validations</h3>
          </div>
          {summary.recent_validations.length === 0 ? (
            <div className="empty-state"><p>No recent validations</p></div>
          ) : (
            <div className="table-container">
              <table>
                <thead>
                  <tr><th>Application</th><th>Type</th><th>Status</th></tr>
                </thead>
                <tbody>
                  {summary.recent_validations.slice(0, 5).map(v => (
                    <tr key={v.id} onClick={() => navigate('/validations')} style={{ cursor: 'pointer' }}>
                      <td>{v.application_name}</td>
                      <td>{v.validation_type.replace('_', ' ')}</td>
                      <td><span className={`pill ${getValidationStatusPill(v.status)}`}>{v.status}</span></td>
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