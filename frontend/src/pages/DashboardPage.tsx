import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_summary } from '../api-client';
import type { DashboardSummary, DeploymentResponse } from '../types';

function getDeploymentStatusPill(status: string) {
  const map: Record<string, string> = {
    pending: 'pill-gray', in_progress: 'pill-blue', canary: 'pill-yellow',
    rolling_out: 'pill-orange', completed: 'pill-green', rolled_back: 'pill-red', failed: 'pill-dark-red'
  };
  return map[status] || 'pill-gray';
}

function getEnvironmentBadge(env: string) {
  const map: Record<string, string> = { development: 'pill-gray', staging: 'pill-yellow', production: 'pill-green' };
  return map[env] || 'pill-gray';
}

export default function DashboardPage() {
  const navigate = useNavigate();
  const [data, setData] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        const summary = await get_dashboard_summary();
        setData(summary);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="empty-state"><p className="empty-state-title">Error</p><p>{error}</p></div>;
  if (!data) return null;

  return (
    <div>
      <div className="page-header"><h1 className="page-title">Migration Dashboard</h1></div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/components')}>
          <div className="stat-value">{data.total_components}</div>
          <div className="stat-label">Total Components</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/components?status=completed')}>
          <div className="stat-value" style={{ color: 'var(--color-success)' }}>{data.completed_components}</div>
          <div className="stat-label">Completed</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/components?status=in_progress')}>
          <div className="stat-value" style={{ color: 'var(--color-info)' }}>{data.in_progress_components}</div>
          <div className="stat-label">In Progress</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/components?status=blocked')}>
          <div className="stat-value" style={{ color: 'var(--color-error)' }}>{data.blocked_components}</div>
          <div className="stat-label">Blocked</div>
        </div>
      </div>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-value">{data.overall_progress_percent.toFixed(1)}%</div>
          <div className="stat-label">Overall Progress</div>
          <div className="progress-bar" style={{ marginTop: '0.5rem' }}>
            <div className="progress-fill" style={{ width: `${data.overall_progress_percent}%` }} />
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{data.average_test_coverage.toFixed(1)}%</div>
          <div className="stat-label">Avg Test Coverage</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{data.passing_test_suites}/{data.total_test_suites}</div>
          <div className="stat-label">Passing Test Suites</div>
        </div>
      </div>
      <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
        <div className="wave-card" onClick={() => navigate('/components?wave=wave_1')}>
          <div className="wave-title"><span className="pill pill-purple">Wave 1</span></div>
          <div className="wave-progress">{data.wave_1_progress.toFixed(1)}%</div>
          <div className="progress-bar"><div className="progress-fill" style={{ width: `${data.wave_1_progress}%`, background: 'var(--color-purple)' }} /></div>
        </div>
        <div className="wave-card" onClick={() => navigate('/components?wave=wave_2')}>
          <div className="wave-title"><span className="pill pill-indigo">Wave 2</span></div>
          <div className="wave-progress">{data.wave_2_progress.toFixed(1)}%</div>
          <div className="progress-bar"><div className="progress-fill" style={{ width: `${data.wave_2_progress}%`, background: 'var(--color-indigo)' }} /></div>
        </div>
        <div className="wave-card" onClick={() => navigate('/components?wave=wave_3')}>
          <div className="wave-title"><span className="pill pill-teal">Wave 3</span></div>
          <div className="wave-progress">{data.wave_3_progress.toFixed(1)}%</div>
          <div className="progress-bar"><div className="progress-fill" style={{ width: `${data.wave_3_progress}%`, background: 'var(--color-teal)' }} /></div>
        </div>
      </div>
      <div className="card" style={{ marginTop: '1.5rem' }}>
        <div className="card-header">Recent Deployments</div>
        <div className="card-body">
          {data.recent_deployments.length === 0 ? (
            <div className="empty-state">No recent deployments</div>
          ) : (
            <ul className="recent-list">
              {data.recent_deployments.slice(0, 5).map((d: DeploymentResponse) => (
                <li key={d.id} className="recent-item" onClick={() => navigate(`/deployments/${d.id}`)}>
                  <div>
                    <strong>{d.version}</strong>
                    <span className={`pill ${getEnvironmentBadge(d.environment)}`} style={{ marginLeft: '0.5rem' }}>{d.environment}</span>
                  </div>
                  <span className={`pill ${getDeploymentStatusPill(d.status)}`}>{d.status.replace('_', ' ')}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}