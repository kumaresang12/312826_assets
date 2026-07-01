import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStatsResponse } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const loadStats = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await get_dashboard_stats();
      setStats(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadStats();
  }, []);
  const today = new Date().toISOString().split('T')[0];
  const formatCurrency = (n: number) => `₹${n.toFixed(2)}`;
  const formatPercent = (n: number) => `${n.toFixed(1)}%`;
  if (loading) {
    return <div className="loading"><div className="spinner"></div>Loading...</div>;
  }
  if (error) {
    return <div className="error">{error}</div>;
  }
  if (!stats) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <button className="btn btn-secondary" onClick={loadStats}>🔄 Refresh</button>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate(`/orders?date_from=${today}&date_to=${today}`)}>
          <div className="stat-label">Total Orders Today</div>
          <div className="stat-value">{stats.total_orders_today}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/subscriptions?status=active')}>
          <div className="stat-label">Active Subscriptions</div>
          <div className="stat-value">{stats.active_subscriptions}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/restaurants?status=active')}>
          <div className="stat-label">Active Restaurants</div>
          <div className="stat-value">{stats.active_restaurants}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Revenue Today</div>
          <div className="stat-value">{formatCurrency(stats.total_revenue_today)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">On-time Delivery Rate</div>
          <div className="stat-value">{formatPercent(stats.on_time_delivery_rate)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Avg Delivery Time</div>
          <div className="stat-value">{stats.average_delivery_time_minutes.toFixed(0)} min</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Active Clusters</div>
          <div className="stat-value">{stats.active_clusters}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Conversion Rate</div>
          <div className="stat-value">{formatPercent(stats.subscription_conversion_rate)}</div>
        </div>
      </div>
      <div className="card">
        <div className="card-header">Orders by Status</div>
        <div className="card-body">
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem' }}>
            <span className="pill pill-gray">Pending: {stats.orders_by_status.pending}</span>
            <span className="pill pill-blue">Confirmed: {stats.orders_by_status.confirmed}</span>
            <span className="pill pill-yellow">Preparing: {stats.orders_by_status.preparing}</span>
            <span className="pill pill-orange">Ready: {stats.orders_by_status.ready}</span>
            <span className="pill pill-purple">Out for Delivery: {stats.orders_by_status.out_for_delivery}</span>
            <span className="pill pill-green">Delivered: {stats.orders_by_status.delivered}</span>
            <span className="pill pill-red">Cancelled: {stats.orders_by_status.cancelled}</span>
          </div>
        </div>
      </div>
      <div className="card top-restaurants">
        <div className="card-header">Top Restaurants</div>
        <div className="card-body">
          {stats.top_restaurants.length === 0 ? (
            <p style={{ color: 'var(--gray-500)' }}>No data available</p>
          ) : (
            stats.top_restaurants.map(r => (
              <div key={r.id} className="top-restaurant-item" onClick={() => navigate(`/restaurants`)}>
                <span className="top-restaurant-name">{r.name}</span>
                <div className="top-restaurant-stats">
                  <span>{r.total_orders} orders</span>
                  <span>{formatCurrency(r.revenue)}</span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}