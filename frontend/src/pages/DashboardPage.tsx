import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStats, DashboardStatsParams } from '../types';

export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<DashboardStatsParams>({});

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await get_dashboard_stats(filters);
        setStats(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [filters]);

  const formatCurrency = (val: number) => `₹${val.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`;

  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!stats) return null;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label>From Date</label>
          <input type="date" value={filters.from_date || ''} onChange={e => setFilters({ ...filters, from_date: e.target.value || undefined })} />
        </div>
        <div className="filter-group">
          <label>To Date</label>
          <input type="date" value={filters.to_date || ''} onChange={e => setFilters({ ...filters, to_date: e.target.value || undefined })} />
        </div>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/orders')}>
          <div className="stat-value">{stats.total_orders}</div>
          <div className="stat-label">Total Orders</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/orders?status=pending')}>
          <div className="stat-value">{stats.pending_orders}</div>
          <div className="stat-label">Pending Orders</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.orders_in_progress}</div>
          <div className="stat-label">In Progress</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.delivered_today}</div>
          <div className="stat-label">Delivered Today</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{formatCurrency(stats.total_revenue)}</div>
          <div className="stat-label">Total Revenue</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/restaurants?status=active')}>
          <div className="stat-value">{stats.active_restaurants}</div>
          <div className="stat-label">Active Restaurants</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/delivery-partners?status=available')}>
          <div className="stat-value">{stats.active_delivery_partners}</div>
          <div className="stat-label">Active Partners</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.average_delivery_time_minutes ? `${Math.round(stats.average_delivery_time_minutes)} min` : '-'}</div>
          <div className="stat-label">Avg Delivery Time</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.on_time_delivery_rate ? `${(stats.on_time_delivery_rate * 100).toFixed(1)}%` : '-'}</div>
          <div className="stat-label">On-Time Rate</div>
        </div>
      </div>
    </div>
  );
}