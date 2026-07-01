import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStats } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const loadStats = async () => {
    setLoading(true);
    try {
      const data = await get_dashboard_stats();
      setStats(data);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadStats(); }, []);
  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="empty-state"><p>Error: {error}</p></div>;
  if (!stats) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <button className="btn btn-secondary" onClick={loadStats}>🔄 Refresh</button>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/orders')}>
          <div className="stat-label">Total Orders Today</div>
          <div className="stat-value">{stats.total_orders_today}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/orders?status=pending')}>
          <div className="stat-label">Pending Orders</div>
          <div className="stat-value">{stats.orders_pending}</div>
          <div className="stat-subtitle">Awaiting confirmation</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/orders?status=preparing')}>
          <div className="stat-label">In Progress</div>
          <div className="stat-value">{stats.orders_in_progress}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/orders?status=delivered')}>
          <div className="stat-label">Delivered</div>
          <div className="stat-value">{stats.orders_delivered}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/drivers?status=available')}>
          <div className="stat-label">Active Drivers</div>
          <div className="stat-value">{stats.active_drivers}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">On-Time Rate</div>
          <div className="stat-value">{stats.on_time_rate.toFixed(1)}%</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Avg Delivery Time</div>
          <div className="stat-value">{stats.avg_delivery_time_minutes.toFixed(0)} min</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Revenue Today</div>
          <div className="stat-value">${stats.total_revenue_today.toFixed(2)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Late Orders</div>
          <div className="stat-value" style={{ color: stats.late_orders_today > 0 ? 'var(--danger)' : 'inherit' }}>
            {stats.late_orders_today}
          </div>
        </div>
      </div>
    </div>
  );
}