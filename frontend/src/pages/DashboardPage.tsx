import { useState, useEffect } from 'react';
import { get_dashboard_summary } from '../api-client';
import type { DashboardSummary } from '../types';
export default function DashboardPage() {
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
  if (error) return <div className="error-message">{error}</div>;
  if (!data) return null;
  const getStatusPillClass = (status: string) => {
    switch (status) {
      case 'not_started': return 'pill-gray';
      case 'in_progress': return 'pill-blue';
      case 'completed': return 'pill-green';
      case 'blocked': return 'pill-red';
      default: return 'pill-gray';
    }
  };
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
      </div>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Overall Progress</div>
          <div className="stat-value primary">{data.overall_progress_percent.toFixed(1)}%</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Components</div>
          <div className="stat-value">{data.total_components}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Migrated Components</div>
          <div className="stat-value">{data.migrated_components}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Active Waves</div>
          <div className="stat-value">{data.waves_summary.length}</div>
        </div>
      </div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="card-header">Waves Summary</div>
        <div className="card-body">
          {data.waves_summary.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-text">No waves created yet</div>
            </div>
          ) : (
            <div className="waves-summary-grid">
              {data.waves_summary.map((wave) => (
                <div key={wave.wave_id} className="wave-card">
                  <div className="wave-card-header">
                    <div>
                      <div className="wave-card-title">Wave {wave.wave_number}: {wave.wave_name}</div>
                      <span className={`pill ${getStatusPillClass(wave.status)}`}>{wave.status.replace('_', ' ')}</span>
                    </div>
                  </div>
                  <div className="wave-card-progress">
                    <div className="progress-bar" style={{ flex: 1 }}>
                      <div className="progress-fill" style={{ width: `${wave.progress_percent}%` }} />
                    </div>
                    <span>{wave.progress_percent.toFixed(1)}%</span>
                  </div>
                  <div style={{ fontSize: '0.875rem', color: 'var(--color-text-muted)', marginTop: '0.5rem' }}>
                    {wave.component_count} components
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="card-header">Components by Status</div>
        <div className="card-body">
          <div className="status-grid">
            <div className="status-item">
              <div className="status-count">{data.components_by_status.pending}</div>
              <div className="status-label">Pending</div>
            </div>
            <div className="status-item">
              <div className="status-count">{data.components_by_status.in_progress}</div>
              <div className="status-label">In Progress</div>
            </div>
            <div className="status-item">
              <div className="status-count">{data.components_by_status.migrated}</div>
              <div className="status-label">Migrated</div>
            </div>
            <div className="status-item">
              <div className="status-count">{data.components_by_status.testing}</div>
              <div className="status-label">Testing</div>
            </div>
            <div className="status-item">
              <div className="status-count">{data.components_by_status.verified}</div>
              <div className="status-label">Verified</div>
            </div>
          </div>
        </div>
      </div>
      <div className="card">
        <div className="card-header">Latest Quality Metrics</div>
        <div className="card-body">
          <div className="metrics-grid">
            <div className="metric-card">
              <div className="stat-label">Unit Coverage</div>
              <div className="metric-value">{data.latest_metrics.unit_coverage !== null ? `${data.latest_metrics.unit_coverage.toFixed(1)}%` : '-'}</div>
            </div>
            <div className="metric-card">
              <div className="stat-label">Integration Coverage</div>
              <div className="metric-value">{data.latest_metrics.integration_coverage !== null ? `${data.latest_metrics.integration_coverage.toFixed(1)}%` : '-'}</div>
            </div>
            <div className="metric-card">
              <div className="stat-label">E2E Coverage</div>
              <div className="metric-value">{data.latest_metrics.e2e_coverage !== null ? `${data.latest_metrics.e2e_coverage.toFixed(1)}%` : '-'}</div>
            </div>
            <div className="metric-card">
              <div className="stat-label">Performance</div>
              <div className="metric-value">{data.latest_metrics.performance !== null ? `${data.latest_metrics.performance.toFixed(1)}%` : '-'}</div>
            </div>
            <div className="metric-card">
              <div className="stat-label">Accessibility</div>
              <div className="metric-value">{data.latest_metrics.accessibility !== null ? `${data.latest_metrics.accessibility.toFixed(1)}%` : '-'}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}