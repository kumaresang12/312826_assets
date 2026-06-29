import { useState, useEffect } from 'react';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStatsResponse } from '../types';
export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null);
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
  if (loading) return <div className="loading"><div className="spinner" /></div>;
  if (error) return <div className="empty-state">Error: {error}</div>;
  if (!stats) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
      </div>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-value">{stats.total_orders}</div>
          <div className="stat-label">Total Orders</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.pending_orders}</div>
          <div className="stat-label">Pending</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.preparing_orders}</div>
          <div className="stat-label">Preparing</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.ready_orders}</div>
          <div className="stat-label">Ready</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.completed_orders}</div>
          <div className="stat-label">Completed</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">CHF {stats.total_revenue.toFixed(2)}</div>
          <div className="stat-label">Revenue</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.on_time_delivery_rate.toFixed(1)}%</div>
          <div className="stat-label">On-Time Rate</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.average_delivery_time_minutes.toFixed(0)} min</div>
          <div className="stat-label">Avg Delivery Time</div>
        </div>
      </div>
    </div>
  );
}