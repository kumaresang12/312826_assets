import { useState, useEffect } from 'react';
import { get_dashboard_metrics } from '../api-client';
import type { DashboardMetrics } from '../types';

export default function MetricsPage() {
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      try {
        const data = await get_dashboard_metrics();
        setMetrics(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);
  if (loading) return <div>Loading metrics...</div>;
  if (error) return <div className="toast error">{error}</div>;
  if (!metrics) return null;
  return (
    <div>
      <h1 className="page-title">Metrics</h1>
      <div className="stats-grid">
        <div className="stat-card"><div className="stat-label">Total</div><div className="stat-value">{metrics.total_requests}</div></div>
        <div className="stat-card"><div className="stat-label">Open</div><div className="stat-value">{metrics.open_requests}</div></div>
        <div className="stat-card"><div className="stat-label">Resolved</div><div className="stat-value">{metrics.resolved_requests}</div></div>
        <div className="stat-card"><div className="stat-label">Avg Time</div><div className="stat-value">{metrics.avg_resolution_time_hours.toFixed(1)}h</div></div>
      </div>
    </div>
  );
}