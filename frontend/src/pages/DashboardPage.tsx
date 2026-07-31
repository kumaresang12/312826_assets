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
  if (loading) {
    return <div className="loading-page"><div className="loading-spinner"></div></div>;
  }
  if (error) {
    return <div className="card"><p style={{ color: 'var(--danger)' }}>Error: {error}</p></div>;
  }
  if (!stats) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <button className="refresh-btn" onClick={loadStats} title="Refresh">🔄</button>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/vehicles')}>
          <div className="stat-value">{stats.total_vehicles}</div>
          <div className="stat-label">Total Vehicles</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/vehicles')}>
          <div className="stat-value">{stats.available_vehicles}</div>
          <div className="stat-label">Available Vehicles</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/shipments?status=pending')}>
          <div className="stat-value">{stats.pending_shipments}</div>
          <div className="stat-label">Pending Shipments</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/shipments')}>
          <div className="stat-value">{stats.in_transit_shipments}</div>
          <div className="stat-label">In Transit</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/shipments')}>
          <div className="stat-value">{stats.delivered_shipments}</div>
          <div className="stat-label">Delivered Today</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/routes?status=in_progress')}>
          <div className="stat-value">{stats.active_routes}</div>
          <div className="stat-label">Active Routes</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.total_distance_today.toFixed(1)} km</div>
          <div className="stat-label">Total Distance Today</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{(stats.average_vehicle_utilization * 100).toFixed(1)}%</div>
          <div className="stat-label">Avg Utilization</div>
        </div>
      </div>
      <div className="card">
        <h2 style={{ fontSize: '1.125rem', marginBottom: '1rem' }}>Today's Summary</h2>
        <p>Total shipments today: <strong>{stats.total_shipments_today}</strong></p>
      </div>
    </div>
  );
}