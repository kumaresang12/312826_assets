import { useState, useEffect } from 'react'
import { get_dashboard_metrics } from '../api-client'
import type { DashboardMetricsResponse, DashboardMetricsParams } from '../types'

export default function MetricsPage() {
  const [metrics, setMetrics] = useState<DashboardMetricsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<DashboardMetricsParams>({
    time_range: '1h'
  });

  const loadMetrics = async (params: DashboardMetricsParams) => {
    try {
      setLoading(true);
      setError(null);
      const data = await get_dashboard_metrics(params);
      setMetrics(data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMetrics(filters);
  }, [filters]);

  if (loading) {
    return (
      <div className="loading">
        Loading metrics...
      </div>
    );
  }

  if (error) {
    return (
      <div className="card">
        <div style={{ color: 'var(--error-color)' }}>
          Error loading metrics: {error}
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Metrics</h1>
        <p className="page-subtitle">System performance and incident analytics</p>
      </div>

      {metrics && (
        <div className="metrics-grid">
          <div className="metric-card">
            <div className="metric-value">{metrics.total_incidents}</div>
            <div className="metric-label">Total Incidents</div>
          </div>
          <div className="metric-card">
            <div className="metric-value">{metrics.active_incidents}</div>
            <div className="metric-label">Active Incidents</div>
          </div>
          <div className="metric-card">
            <div className="metric-value">{metrics.mttr_minutes.toFixed(0)}m</div>
            <div className="metric-label">Mean Time to Resolution</div>
          </div>
          <div className="metric-card">
            <div className="metric-value">{(metrics.auto_remediation_rate * 100).toFixed(1)}%</div>
            <div className="metric-label">Auto Remediation Rate</div>
          </div>
        </div>
      )}
    </div>
  );
}